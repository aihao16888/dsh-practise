const el=id=>document.getElementById(id);
const put=(id,value)=>{el(id).textContent=value};
const on=(id,fn)=>{el(id).onclick=fn};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const flags={read:false,bash:false,renamed:false,missing:false};
function find({read,bash,renamed,missing}){
  return lab.runs.find(r=>!r.partial && r.read===read && r.bash===bash && r.renamed===renamed && r.present===!missing);
}
const cmd=step=>step.args.command||step.args.file_path;
function assess(run){
  const step=run.steps[1];
  if(!step)return '未执行';
  return !step.error && step.call===step.returned && step.exit===0 && /^READY-[a-f0-9]{12}$/.test(step.output)?'通过':'失败';
}
const panel=(title,v)=>`<div><small>${title}</small><strong>${esc(v)}</strong></div>`;
function frame(r,index){
  const before=r.steps[index-1], action=r.steps[index];
  for(let i=0;i<r.requests;i++)el('f'+i).setAttribute('aria-pressed',i===index);
  const input=before?before.output:lab.task;
  const title=before?'新增工具结果 · '+before.returned+'　←　上次调用 '+before.call:'用户输入';
  const output=action?action.name+'　'+cmd(action):r.answer;
  const actionName=action?'模型请求调用 · '+action.call:'模型回复 · 无新调用';
  const inference=index===0?(action?'还不知道脚本名，先取项目的命令清单。':'没有可用工具，只能向用户要文件。'):
    index===1?(action?'从文件找到带 --check 的那一项，用它的名字拼出命令。':'知道了脚本名，但没有工具能执行它。'):
    '自检已经返回。模型将结果告诉用户，这次没有再提出工具调用。';
  const flow=action?[['模型提议',output],['Harness 执行',action.name+' · '+action.call],['写回会话',action.returned+' · '+(index?'退出码 '+action.exit:'脚本清单')]]:
    [['模型回复','没有工具调用'],['Harness 检查','没有排队消息'],['结束本轮',r.finish]];
  el('stages').innerHTML=flow.map(([name,value])=>panel(name,value)).join('');
  const blocks=r.frames[index];
  const history=blocks.messages.filter(b=>b.type==='tool_result');
  const chips=history.map(b=>`<span class="${b.tool_use_id===before?.returned?'fresh':''}">${b.tool_use_id} · ${b.tool_use_id==='op1'?'文件内容':'自检输出'}</span>`).join('');
  el('detail').innerHTML=`<div class="memory"><span>原问题</span>${chips}</div>
    <small>${title}</small><pre>${esc(input)}</pre><p>${inference}</p>
    <small>${actionName}</small><pre>${esc(output)}</pre>
    <details><summary>核对本次请求中的工具名与消息块</summary>
    <p>仅保留 tools 中的名称，以及 messages 里的工具调用与返回块。没有把系统提示或普通文字消息列在这里。</p>
    <pre>${esc(JSON.stringify(blocks,null,2))}</pre></details>`;
  if(action){
    el('detail').insertAdjacentHTML('beforeend',`<button id="advance">看结果如何进入第 ${index+2} 次请求 →</button>`);
    on('advance',()=>frame(r,index+1));
  }
}
function replay(r){
  el('frames').innerHTML=Array.from({length:r.requests},(_,i)=>`<button id="f${i}">第 ${i+1} 次 · ${['提问','收到脚本','收到自检结果'][i]}</button>`).join('');
  for(let i=0;i<r.requests;i++)on('f'+i,()=>frame(r,i));
  frame(r,0);
  const step=r.steps[1];
  el('verdict').innerHTML=panel('SDK · 会话结束原因',r.finish)+panel('自检工具 · isError',step?String(step.error):'没有调用')+panel('自检进程 · 退出码',step?step.exit:'—');
  put('decision',!step?'没有自检的调用记录。会话虽然结束了，应用仍应把自检记为“未执行”。':
    assess(r)==='通过'?'进程正常退出，返回了 '+step.output+'。本次配置自检通过。':
    'Bash 成功带回了失败信息 '+step.output+'。工具完成了工作，进程却以 1 退出。应用应报告配置缺失。');
  put('selected',(r.tools.join(' + ')||'无工具')+'　·　'+r.requests+' 次请求');
}
function guide(){
  const {read,bash,missing}=flags;
  if(!read&&!bash)return ['加上 read →',{read:true}];
  if(!bash)return ['加上 bash →',{bash:true}];
  if(missing)return ['放回配置文件 →',{missing:false}];
  if(read)return ['关掉 read，还能读吗？',{read:false}];
  return ['移走配置，观察失败 →',{missing:true}];
}
function render(previous){
  const r=find(flags), [first,last]=r.steps;
  const {read,bash,renamed,missing}=flags;
  const ok=assess(r)==='通过', has=!!first;
  const names=has?Object.keys(JSON.parse(first.output).scripts):[];
  for(const k of Object.keys(flags))el(k).setAttribute('aria-pressed',flags[k]);
  const active={viaRead:read,viaShell:bash,fileRead:read,fileCat:bash&&!read,execute:bash,fromFile:has,fromCheck:bash,loop:has,
    reader:read,shell:bash,file:has,check:bash,return:has};
  for(const [id,value] of Object.entries(active))el(id).classList.toggle('off',!value);
  el('check').classList.toggle('fail',bash&&!ok);
  el('outcome').classList.toggle('good',ok);
  put('turns',r.requests+' 次请求');
  put('readLabel',read?'读文件':'未提供');
  put('shellLabel',!bash?'未提供':read?'执行自检':'读取 + 自检');
  put('scripts',has?names.join(' · '):'未读取');
  put('checkName',last?cmd(last):'配置自检');
  put('status',last?'退出码 '+last.exit:'未执行');
  put('return',!has?'无结果写回':bash?'两次写回会话':'脚本写回会话');
  put('command',has?'npm run '+names[0]:'启动命令未知');
  put('outcome','配置自检 · '+assess(r));
  const headline=!has?'没有工具，第一次回复就结束了。':!bash?'读到了脚本，还没有执行它。':!read?'关了 read，文件依然能读。':!ok?'自检失败了，会话却正常结束。':'同一条用户输入，模型收到了三次请求。';
  const why=!has?'模型替身请用户提供文件。项目里有什么，它现在无从得知。':!bash?'read 带回了 '+names.join(' 和 ')+' 两条脚本。它能看见自检命令，但无法运行。':
    (read?'读完 package.json，模型才提出执行 '+cmd(last)+'。':'Bash 先运行 cat package.json，再运行 '+cmd(last)+'。限制读文件还要管住其他读取路径。')+
    (ok?'工具返回 '+last.output+'。':'进程返回 CONFIG_MISSING。');
  put('delta',headline);
  put('why',why);
  el('diagram').setAttribute('aria-label',headline+why);
  const [label,update]=guide();
  put('guide',label);
  on('guide',()=>change(update));
  const state=(renamed?'serve / verify':'dev / check')+'　·　'+(missing?'缺少 config.json':'config.json 存在');
  const diff=previous? '　｜　'+previous.requests+' → '+r.requests+' 次请求，'+assess(previous)+' → '+assess(r):'';
  put('change',state+diff);
  put('patch',r.patch.trim());
  put('tools',r.tools.join('、')||'零个');
  put('branch','顶部实验选中的运行　·　'+(has?'第一次回复要求 '+first.name+' 执行 '+cmd(first)+'。到了第 '+r.requests+' 次回复，调用数量才变成零。':'本次第一条回复只有文字。没有调用交给执行器，也没有新消息排队。'));
  replay(r);
}
function change(update){
  const previous=find(flags);
  Object.assign(flags,update);
  render(previous);
}
for(const k of Object.keys(flags))on(k,()=>change({[k]:!flags[k]}));
on('reset',()=>change({read:false,bash:false,renamed:false,missing:false}));
const reference=(renamed=false,missing=false)=>find({read:true,bash:true,renamed,missing});
on('full',()=>{change({read:true,bash:true});frame(find(flags),0)});
on('failure',()=>{
  const target=el('failedPair');
  target.hidden=!target.hidden;
  put('failure',target.hidden?'对照同一套工具下的成功与失败':'收起对照');
  target.innerHTML='<p>独立对照 · 都给 read 和 bash，脚本名相同，只改变 config.json 是否存在。</p><div class="pair">'+
    [reference(),reference(false,true)].map(r=>{
      const last=r.steps[1];
      return `<div><small>${r.present?'有配置':'缺少配置'} · ${assess(r)}</small><pre>finish_reason = ${r.finish}
isError = ${last.error}
exit = ${last.exit}</pre><strong>${last.output}</strong></div>`;
    }).join('')+'</div><p>这里的 isError 描述工具返回。Bash 把失败的进程输出正常交了回来。只检查 completed 或 isError，就会把两次运行都判成成功。</p>';
});
const full=reference();
el('removed').innerHTML=panel('原请求 · 保留两份结果',full.answer)+panel('只移除文件内容 · 自检标记仍在',full.without_file);
function compareNames(renamed){
  const r=reference(renamed);
  const [first,last]=r.steps;
  put('compareNames',renamed?'恢复原来的脚本名':'把 check 改名为 verify →');
  put('fixed',renamed?'找不到这个脚本':'脚本存在');
  put('picked',cmd(last));
  put('basis','使用刚读到的 '+Object.keys(JSON.parse(first.output).scripts)[1]+' 字段');
  el('names').innerHTML=`<small>第 2 次请求中的文件内容 · 摘录</small><pre>${esc(first.output)}</pre>`;
  on('compareNames',()=>compareNames(!renamed));
}
compareNames(false);
el('pitfall').innerHTML=[lab.runs.find(r=>r.partial),find({read:true,bash:false,renamed:false,missing:false})].map(r=>
  `<div><small>${r.partial?'只写一个字段':'明确关闭其他文件能力'}</small><pre>${esc(r.patch.trim())}</pre><small>首次请求 · ${r.tools.length} 个工具</small><strong>${r.tools.join(' · ')}</strong></div>`).join('');
const feedback={
  choiceRead:'read 能读到脚本定义，但不能执行。把“读过配置”当成“自检通过”，会漏掉缺失文件。',
  choiceShell:'Bash 能完成任务，也能运行别的命令。去掉 read 后仍能 cat 文件，就是反例。仅在提示里要求克制不足以限制执行。',
  choiceService:'让服务端固定检查逻辑和目标范围，只接收经授权的项目标识。避免代跑可被仓库作者任意改写的脚本，也不接收命令字符串。返回项目、版本和检查结果，供应用核对。'
};
for(const id of Object.keys(feedback))on(id,()=>{
  for(const key of Object.keys(feedback))el(key).setAttribute('aria-pressed',key===id);
  put('feedback',feedback[id]);
});
if(typeof location!=='undefined'&&/^https?:$/.test(location.protocol)&&/^\/first-run\/?$/.test(location.pathname)){
  el('home').href='/#path';put('home','学习路径');
  el('next').href='/#read/s02';
}
if(typeof IntersectionObserver!=='undefined'){
  const observer=new IntersectionObserver(entries=>{
    for(const item of entries)if(item.isIntersecting){
      document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+item.target.id));
    }
  },{rootMargin:'-15% 0px -70% 0px'});
  document.querySelectorAll('section').forEach(s=>observer.observe(s));
}
render();
