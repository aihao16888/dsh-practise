const by=id=>document.getElementById(id);
const find=(strategy,profile='sdk-minimal')=>runs.find(r=>r.case===strategy&&r.profile===profile);
const html=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const code=s=>'<code>'+html(s)+'</code>';
const all=q=>Array.from(document.querySelectorAll(q));
const paths={say:'照抄说明',inspect:'只查配置',verify:'执行自检',bad:'缺少参数',missing:'删掉配置'};
function stepData(r,i){
  const action=r.actions[i],prev=r.actions[i-1];
  const last=!action;
  return {label:last?'交回答案':['尝试启动','检查配置','执行自检'][i],
    received:prev?prev.output:'旧说明说用 npm start。请找出这个项目的启动命令，并做一次启动自检。',
    choice:last?r.answer:action.tool+'  ·  '+action.argument,
    reason:last?({say:'唯一依据是用户转述的旧说明。没有任何工具结果。',inspect:'文件声明了 dev。入口能否运行仍未验证。',missing:'配置缺失。脚本仍然存在，但本次自检没有通过。',verify:'自检进程产生的随机标记已回到模型。这次证据比配置多了一步。'})[r.case]:
    ['模型请求尝试旧命令。工具报告缺少 start，下一步才有理由查配置。','失败信息改变了下一步。用 Shell 查看项目实际声明的脚本。','文件声明了 check 脚本。运行它检查端口配置。'][i]};
}
let active='verify',at=0;
function draw(){
 const r=find(active),s=stepData(r,at),action=r.actions[at];
 all('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(active===b.dataset.case)));
 by('meter').textContent=`sdk-minimal　·　1 次 run　/　${r.requests} 次模型请求　/　${r.actions.length} 次工具调用`;
 by('rail').innerHTML=Array.from({length:r.requests},(_,i)=>`<button data-hop="${i}" aria-pressed="${at===i}"><span>${i+1}</span>${stepData(r,i).label}</button>`).join('');
 by('frame').innerHTML=`<div><small>${at?'本次新增的工具结果':'用户的任务'}</small>${code(s.received)}</div>
 <div><small>${action?'模型提出调用':'模型返回文字'}</small>${code(s.choice)}</div>
 ${action?`<div><small>工具交回</small>${code(action.output)}</div>`:''}<p>${s.reason}</p>`;
 by('count').textContent=`请求 ${at+1} / ${r.requests}`;
 by('prev').disabled=at===0;by('next').disabled=at===r.requests-1;
}
function changeStep(n){
 if(n>=0&&n<find(active).requests){at=n;draw()}
}
function profiles(){
 return ['sdk-minimal','sdk'].map(p=>{
  const r=find('verify',p),act=r.actions[1];
  return `<section><h3>${p}</h3><small>相关工具　${Object.keys(r.schemas).join(' · ')}</small><div class="track"><b>${act.tool}</b>${code(act.argument)}<span>找到 dev 脚本</span></div></section>`;
 }).join('');
}
function table(rows){
 return '<div class="table"><table>'+rows.map((row,i)=>'<tr>'+row.map(x=>i?'<td>'+html(x)+'</td>':'<th>'+html(x)+'</th>').join('')+'</tr>').join('')+'</table></div>';
}
const full=find('verify'),bad=find('bad','sdk');
function init(){
 draw();
 const first=full.actions[0];
 by('pair').innerHTML=table([['第二次请求里的字段','配对编号','内容摘录'],['tool_use · id', first.call, first.argument],['tool_result · tool_use_id', first.feedback, first.output]]);
 by('profiles').innerHTML=profiles();
 by('signals').innerHTML=table([['观察位置','本次记录','能据此判断什么'],['Bash 工具','isError = '+full.actions[0].error,'调用返回了内容'],['npm start','退出码 '+full.actions[0].exit,'启动失败，缺少脚本'],['SDK 最终返回',full.finish,'本轮结束，不能单独证明成功']]);
 by('bad').innerHTML=`<div class="terminal"><div>sdk · 参数检查 <span>isError = ${bad.actions[0].error}</span></div><pre>${html(bad.actions[0].output)}</pre></div>`;
 by('records').innerHTML=table([['配置','选择','模型请求','工具调用','最终答复'],...runs.map(r=>[r.profile,paths[r.case],r.requests,r.actions.length,r.answer])]);
 by('outline').innerHTML=all('main h2').map(h=>`<a href="#${h.id}">${h.textContent}</a>`).join('');
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='theme')document.body.classList.toggle('night');
  if(d.case){active=d.case;changeStep(0)}
  if(b.id==='prev')changeStep(at-1);
  if(b.id==='next')changeStep(at+1);
  if(d.hop!==undefined){changeStep(+d.hop);by('rail').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  if(d.pick){
    all('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    by('prediction').textContent=d.pick==='shell'?'对。最小配置仍然能用 Bash 读文件。':'本次实验里，去掉专用工具也没有阻止 Shell 访问文件。';
  }
 });
 const links=all('nav a, #outline a');
 function sync(){
  for(const parent of ['nav','#outline']){
   const local=links.filter(a=>a.closest(parent));
   const current=local.filter(a=>by(a.hash.slice(1)).getBoundingClientRect().top<=152).pop()||local[0];
   local.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
 }
 sync();window.addEventListener('scroll',sync,{passive:true});
}
if(typeof document!=='undefined')init();
