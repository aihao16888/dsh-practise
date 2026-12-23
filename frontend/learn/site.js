// All views use the same topic IDs. URL fragments also work in the offline copy.
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const groups = ['工具与执行','计划与协调','会话与上下文','并发与恢复','插件与集成'];
const questions = ['从模型的一句话，到工具真正运行，中间发生了什么？','任务很长时，怎样拆开、委派，再拿回结果？','一次会话产生的记录，哪些会进入下一次请求？','哪些工作可以并行，遇到失败和超时怎么办？','如何接入外部能力，让应用从 SDK 发起任务？'];
const repo = 'https://github.com/aihao16888/learn-deepseek-harness/blob/test/';
const sha = '694d792285df923a7c11ae86cd107c66d8e082e8';
const source = 'https://github.com/deepseek-ai/deepseek-harness/blob/'+sha+'/';
const id = n => 's'+String(n).padStart(2,'0');
const group = n => Math.floor((n-1)/4);
const esc = str => String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const link = (url,label) => '<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>';
const href = (view,n) => '#'+view+(n?'/'+id(n):'');
let n=0,view='path',denied=true;
function nav(){
  const dest = 'read';
  const savedTop=$('aside').scrollTop;
  $('aside').innerHTML=groups.map((title,i)=>'<a class="group g'+i+'" href="'+href('read',i*4+1)+'">'+title+'</a>'+
    topics.slice(4*i,4*i+4).map((t,j)=>{
      const k=4*i+j+1;
      return '<a title="'+t.cn+'" href="'+href(dest,k)+'"'+(n===k?' aria-current="page" class="current"':'')+'><small>'+id(k)+'</small>'+t.name+'</a>';
    }).join('')).join('');
  $$('#global a').forEach((el,i)=>{
    const v=['path','compare','layers'][i];
    el.href=href(v,v==='path'?0:n);
    el.classList.toggle('sel',view===v || (view==='read'&&i===0));
  });
  $$('#tracks a').forEach((el,i)=>el.classList.toggle('sel',i===Number(view==='practice')));
  $('aside').scrollTop=n?savedTop:0;
  const a=$('aside .current');
  if(a && (a.offsetTop<$('aside').scrollTop || a.offsetTop+a.offsetHeight>$('aside').scrollTop+$('aside').clientHeight))
    $('aside').scrollTop=Math.max(0,a.offsetTop-92);
}
function heading(title,desc){
  return '<h1>'+title+'</h1><p class="lead">'+desc+'</p>';
}
const layers=[
  ['应用入口',[20,16]],['任务协调',[5,6,8,19]],['模型与循环',[1,11,14]],['工具服务',[2,3,4,7,13,15]],['会话与上下文',[9,10,12]],['扩展与接入',[17,18]]
];
let selected=2;
function map(){
  return '<section id="path" class="overview">'+heading('学习路径','从一次岗位搜索出发，沿着 20 个专题读懂 DeepSeek Harness。')+
    (typeof overview==='function'?overview():'')+'<div class="map">'+groups.map((g,i)=>{
      const first=4*i+1;
      return '<section class="band g'+i+'">'+
        '<a class="groupEntry" href="'+href('read',first)+'"><h2><span>0'+(i+1)+'</span>'+g+'<b aria-hidden="true">→</b></h2><p>'+questions[i]+'</p></a>'+
        '<div class="rail">'+topics.slice(i*4,i*4+4).map((t,j)=>'<a href="'+href('read',first+j)+'"><small>'+id(first+j)+'</small>'+t.cn+'</a>').join('')+'</div></section>';
    }).join('')+'</div></section>'+
    '<section class="homeModule" id="compare"><div class="moduleTitle"><h2>版本对比</h2><select id="compareTopic" aria-label="选择对比专题">'+topics.map((t,i)=>'<option value="'+(i+1)+'" '+(i+1===selected?'selected':'')+'>'+id(i+1)+'　'+t.cn+'</option>').join('')+'</select></div>'+
    '<div id="comparisonBody">'+compare(selected)+'</div></section>'+
    '<section class="homeModule" id="layers"><h2>架构层</h2><p>六组职责共用上面的 20 个专题。选中一个模块，查看它接收什么、完成什么、把结果交给谁。</p>'+
    '<div class="stack">'+layers.map(([name,ids],i)=>'<div class="layer g'+i+'"><strong>'+name+'</strong><div>'+ids.map(k=>'<button data-layer="'+k+'" aria-pressed="'+(k===selected)+'">'+topics[k-1].cn+'</button>').join('')+'</div></div>').join('')+'</div>'+
    '<article id="detail">'+architecture(selected)+'</article></section>';
}
function compare(k){
  const t=topics[k-1],tool=k===2;
  const boxes=arr=>arr.map(x=>'<div>'+x+'</div>').join('');
  const L=tool?['收到搜索指令','按名称取函数','调用搜索函数']:['简化假设',t.basic];
  const R=tool?['取得工具定义',denied?'检查拒绝，提前返回':'检查通过',denied?'记录错误，跳过执行':'进入工具函数']:['示例输入',t.input,t.output];
  const label=tool?(denied?'同一条搜索指令，准备阶段就被拒绝。框架能返回错误，同时让搜索函数一次都不运行。':'两边都能进入工具函数。把条件切到「拒绝」，检查右边的返回点和执行次数。'):t.why;
  const c=tool&&denied?topics[2]:t;
  return '<h3>'+t.q+'</h3>'+
    '<div class="compareTop"><span>教学简化版与框架实现</span>'+(tool?'<div id="switch"><button aria-pressed="'+(!denied)+'">允许</button><button aria-pressed="'+denied+'">拒绝</button></div>':'')+'</div>'+
    '<div class="duo"><section><h3>教学简化版</h3>'+boxes(L)+'<b>'+(tool?'进入函数 1 次':'简化假设，仅作对照')+'</b></section>'+
    '<section><h3>DeepSeek Harness</h3>'+boxes(R)+'<b>'+(tool?'进入函数 '+(denied?'0':'1')+' 次':'第 '+c.focus+' 行 · '+c.action)+'</b></section></div>'+
    '<div class="diff"><b>核心差异</b><p>'+label+'</p></div><article>'+
    (tool?'<table><thead><tr><th>运行记录</th><th>能够确认</th><th>仍需核实</th></tr></thead><tbody><tr><td>有搜索指令</td><td>模型请求搜索</td><td>工具是否放行</td></tr><tr><td>有错误结果</td><td>调用未成功</td><td>在哪里失败</td></tr><tr><td>进入工具函数</td><td>实现已被调用</td><td>是否联网成功</td></tr></tbody></table>':'')+
    '<h3>源码依据</h3>'+code(c)+'<p>'+focusNotes[(tool&&denied?3:k)-1]+'</p></article>';
}
function architecture(k){
  const t=topics[k-1],c=lessons[k-1];
  const layer=layers.find(x=>x[1].includes(k))[0];
  return '<div class="moduleTitle"><h3>'+id(k)+'　'+t.cn+'</h3><span class="tag">'+layer+'</span></div>'+
    withDiagram(k,true)+'<div class="localFlow">'+[t.input,t.action,t.output].map((x,i)=>'<div><small>'+['输入','处理','结果'][i]+'</small>'+esc(x)+'</div>').join('')+'</div>'+
    '<p>'+prose(c.lesson)+'</p>'+code(t)+'<a class="fullLesson" href="'+href('read',k)+'">阅读《'+t.cn+'》的完整讲解 ↗</a>';
}
function selectModule(k,area){
  selected=k;
  $('#compareTopic').value=String(k);
  $('#comparisonBody').innerHTML=compare(k);
  for(const button of $$('[data-layer]'))button.setAttribute('aria-pressed',String(+button.dataset.layer===k));
  $('#detail').innerHTML=architecture(k);
  if(typeof bindDiagrams==='function')bindDiagrams();
  if(area==='layers'){
    const target=$('#detail');
    if(target.getBoundingClientRect().top>window.innerHeight-190)target.scrollIntoView({block:'start'});
  }
}
function bindMap(){
  $('#compareTopic').onchange=e=>selectModule(Number(e.target.value),'compare');
  $('#comparisonBody').onclick=e=>{
    const b=e.target.closest('#switch button');
    if(!b)return;
    const index=$$('#switch button').indexOf(b);
    denied=index===1;
    $('#comparisonBody').innerHTML=compare(2);
    $$('#switch button')[index].focus({preventScroll:true});
  };
  for(const button of $$('[data-layer]'))button.onclick=()=>selectModule(+button.dataset.layer,'layers');
}
function code(t){
  const pad=Math.min(...t.code.filter(x=>x.trim()).map(x=>x.search(/\S/)));
  const snippet=t.code.map((x,j)=>{
    const value=esc(x.slice(pad)).replace(/(\/\/.*)|('[^']*')|\b(await|const|return|let|if|else|function|throw|true|false|undefined|new|try|catch|export)\b/g,
      (a,b,c)=>'<span class="'+(b?'cm':c?'str':'kw')+'">'+a+'</span>');
    return '<div class="line'+(j+t.start===t.focus?' hit':'')+'"><i>'+(t.start+j)+'</i><code>'+value+'</code></div>';
  }).join('');
  return '<figure><figcaption>'+link(source+t.path+'#L'+t.start+'-L'+t.end,t.path+' <b>L'+t.start+'–'+t.end+'</b>')+'</figcaption><div class="code">'+snippet+'</div></figure>';
}
const picks = new Map();
const positions = new Map();
let activeRoute='', timer;
const prose = str => esc(str).replace(/\b[A-Za-z][\w]*(?:[./-][\w]+)*\b/g,x=>x.length===1||['JSON','AI','SDK','MCP'].includes(x)?x:'<code>'+x+'</code>');
function casePanel(c,stage){
  const examples=c.examples;
  const columns=examples.map((xs,i)=>
    '<div class="route"><strong>'+xs[0]+'</strong>'+
    xs.slice(1).map((x,j)=>'<div class="way '+(j===stage?'here':j<stage?'past':'later')+'">'+esc(x)+'</div>').join('')+'</div>').join('');
  const notes=[
    '先比较两边的输入。',
    examples[0][2]===examples[1][2]?'目前两边条件相同。':'观察这个条件怎样影响下一步。',
    examples[0][3]+'　／　'+examples[1][3],
    c.contrast
  ];
  return '<div class="pair">'+columns+'</div><div class="caption"><span>第 '+(stage+1)+' / 4 步</span>'+
    esc(notes[stage])+' <button data-evidence>看第 '+c.parts[c.keyPart].focus+' 行 ↘</button></div>';
}
function experiment(c){
  return '<section class="experiment"><div class="deck"><b>对照推演</b><small>教学示例</small>'+
   '<button data-back aria-label="上一步">‹</button><button data-play>重播</button><button data-next aria-label="下一步">›</button></div>'+
   '<div id="case">'+casePanel(c,3)+'</div><input aria-label="推演步骤" type="range" min="0" max="3" step="1" value="3" id="scrub"></section>';
}
function special(){
  if(n===1)return '<h2>同样一句话，拆开回复再看</h2><table><thead><tr><th>屏幕上显示的文字</th><th>内容块类型</th><th>工具指令数</th></tr></thead><tbody><tr><td>我会搜索</td><td><code>text</code></td><td>0</td></tr><tr><td>我会搜索</td><td><code>text</code> ＋ <code>tool-call</code></td><td>1</td></tr></tbody></table>';
  if(n===10)return '<h2>把五条记录逐条对上</h2><p>这里没有摘要替换，也没有额外注入消息。选取以下五条记录，先试着找出模型需要的三条。</p>'+
    '<table><thead><tr><th>会话事件</th><th>进入请求</th><th>原因</th></tr></thead><tbody>'+
    [['user/message','用户','查深圳岗位'],['step/start','—','记录处理边界'],['assistant/message','助手','回复里已包含指令 A'],['tool/call','—','只登记调用 A'],['tool/result','工具','把 A 的结果带给模型']].map(x=>'<tr><td><code>'+x[0]+'</code></td><td>'+x[1]+'</td><td>'+x[2]+'</td></tr>').join('')+'</tbody></table>';
  if(n===13)return '<h2>把同一批调用排一次</h2><p>方块同列表示可以重叠执行。试着让读取 B 必须独占，观察写入前多了几组。</p><label class="check"><input type="checkbox" id="serial"> 读取 B 需要独占</label><div id="pool" aria-live="polite">'+pool(false)+'</div>';
  if(n===14)return '<h2>算一次等待时间</h2><p>初始等待 1 秒、最大等待 3 秒。假设没有服务端建议，关闭随机扰动，并且还有重试预算。</p><label class="check">第 <output id="round">3</output> 次重试 <input type="range" min="1" max="5" value="3" id="delay"></label><p id="calc">指数等待 4 秒，实际等待 3 秒。</p>';
  if(n===5)return '<h2>自己写一条待办</h2><p>现有清单里只有「收集岗位」。输入第二条，看首尾空格和同义词分别有什么影响。</p><label class="check">第二条 <input id="todo" value=" 收集岗位 " maxlength="60"></label><p id="verdict" role="status">内容重复，拒绝写入。</p>';
  if(n===20)return '<h2>试一条输入</h2><p>这个简化例子只登记 plan 命令，支持携带参数。试试普通提问、/plan 和 /unknown。</p><label class="check">输入 <input id="prompt" value="/plan" maxlength="100"></label><p role="status" id="verdict">命令分支，交给命令执行器。</p>';
  if(n===2)return '<h2>看到什么，才算执行过？</h2><table><thead><tr><th>能查到的记录</th><th>可以确认</th><th>仍需核实</th></tr></thead><tbody><tr><td>模型给出工具指令</td><td>提出调用</td><td>是否获准</td></tr><tr><td>准备阶段拒绝</td><td>本次提前返回</td><td>拒绝的具体规则</td></tr><tr><td>进入工具函数</td><td>已调用实现</td><td>网络是否成功</td></tr></tbody></table>';
  return '';
}
function pool(exclusive){
  const runs=[];
  for(const [name,solo] of [['读 A',false],['读 B',exclusive],['读 C',false],['写入',true],['读 D',false]]){
    const last=runs[runs.length-1];
    if(!solo && last && !last.solo)last.items.push(name);
    else runs.push({solo,items:[name]});
  }
  return runs.map((x,j)=>'<div class="'+(x.solo?'solo':'')+'"><b>第 '+(j+1)+' 组</b>'+x.items.map(k=>'<span>'+k+'</span>').join('')+'</div>').join('');
}
function experimentTitle(){
  return ['一句承诺和一条指令','模型把搜索交给了谁？','拒绝也需要一份答复','先查深圳，后查广州','谁来核对任务清单？','选择模式的那一刻','先读目录，再取正文','谁等谁的结果？','给会话做一个实时面板','从日志里取出一段对话','排查一条消失的规则','给下一步留一份交接记录','先读、再写、再读','让失败的请求错峰重试','超时信号怎样传下去？','先确定任务交给哪个会话','从安装依赖到启用扩展','两个服务，一个工具名','谁能先开始工作？','文本输入从哪里分流？'][n-1];
}
function read(t){
  const c=lessons[n-1];
  const fileCount=new Set(c.parts.map(p=>p.path)).size;
  return '<div class="heading"><span class="sid">'+id(n)+'</span><h1>'+t.name+'</h1><span class="tag">'+groups[group(n)]+'</span></div>'+
   '<p class="lead">'+c.title+'</p><div class="meta">DeepSeek Harness　·　'+fileCount+' 个文件　·　'+c.parts.length+' 处源码</div>'+
   '<div class="chapnav"><button data-to="learn">机制图</button><button data-to="simulate">推演</button><button data-to="codes">源码</button><button data-to="quiz">自测</button></div>'+
   '<article class="course"><div id="learn">'+withDiagram(n)+'<h2>'+experimentTitle()+'</h2><p>'+prose(c.intro)+'</p></div>'+
   '<div id="simulate">'+(typeof labView==='function'?labView(n):'')+'<details class="walk"><summary>逐步对照两条路径</summary>'+experiment(c)+'</details></div>'+special()+
   '<div id="codes"><h2>跟着源码走一遍</h2><ol class="jumpList">'+c.parts.map((p,j)=>'<li><button data-to="part'+j+'">'+p.h+'<small>'+p.path.split('/').pop()+' · L'+p.focus+'</small></button></li>').join('')+'</ol></div>'+
   c.parts.map((p,j)=>'<section id="part'+j+'"><h3><em>'+(j+1)+'</em>'+p.h+'</h3><p>'+prose(p.desc)+'</p>'+code(p)+'</section>').join('')+
   '<blockquote>'+prose(c.lesson)+'</blockquote>'+
   '<section id="quiz"><h2>试着判断</h2><p>'+prose(c.q)+'</p><div class="choices">'+
   [0,1].map(i=>'<button data-choice="'+i+'">'+c.options[i]+'</button>').join('')+'</div><div role="status" id="feedback"></div></section>'+
   '<p class="bridge">'+c.bridge+'</p><div class="endnav">'+
   (n>1?'<a class="prev" href="'+href('read',n-1)+'">← 上一篇　'+topics[n-2].cn+'</a>':'')+
   (n<topics.length?'<a class="next" href="'+href('read',n+1)+'">下一篇　'+topics[n].cn+' →</a>':'')+'</div></article>';
}
function bindCourse(){
  if(typeof bindLab==='function')bindLab(n);
  const c=lessons[n-1],play=$('[data-play]'),scrub=$('#scrub');
  function stop(){clearInterval(timer);timer=null;play.textContent=Number(scrub.value)===3?'重播':'播放'}
  function show(x){
    const stage=Math.max(0,Math.min(x,3));
    scrub.value=stage;
    $('#case').innerHTML=casePanel(c,stage);
    $('[data-back]').disabled=!stage;
    $('[data-next]').disabled=stage===3;
    if(stage===3||!timer) stop();
  }
  $('#case').onclick=e=>{
    if(!e.target.closest('[data-evidence]'))return;
    stop();
    const block=$('#part'+c.keyPart);
    block.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  show(3);
  $('[data-back]').onclick=()=>{stop();show(Number(scrub.value)-1)};
  $('[data-next]').onclick=()=>{stop();show(Number(scrub.value)+1)};
  scrub.oninput=()=>{stop();show(Number(scrub.value))};
  play.onclick=()=>{
    if(timer){stop();return}
    if(Number(scrub.value)===3)show(0);
    play.textContent='暂停';
    timer=setInterval(()=>show(Number(scrub.value)+1),1400);
  };
  $$('[data-to]').forEach(el=>el.onclick=()=>{
    const target=$('#'+el.dataset.to);
    target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  });
  const answer=i=>{
    picks.set(n,i);
    for(const b of $$('[data-choice]'))b.setAttribute('aria-pressed',String(+b.dataset.choice===i));
    $('#feedback').innerHTML='<strong>'+(i===c.correct?'答对了。':'再想一步。')+'</strong>'+prose(c.why);
  };
  $$('[data-choice]').forEach(b=>b.onclick=()=>answer(+b.dataset.choice));
  if(picks.has(n))answer(picks.get(n));
  if(n===13)$('#serial').onchange=e=>$('#pool').innerHTML=pool(e.target.checked);
  if(n===14)$('#delay').oninput=e=>{
    const value=Number(e.target.value),raw=2**(value-1);
    $('#round').textContent=value;
    $('#calc').textContent='指数等待 '+raw+' 秒，实际等待 '+Math.min(3,raw)+' 秒。';
  };
  if(n===5)$('#todo').oninput=e=>{
    const title=e.target.value.trim();
    $('#verdict').textContent=!title?'清空后没有有效内容。':title==='收集岗位'?'内容重复，拒绝写入。':'通过这一步查重，接着检查任务状态。';
  };
  if(n===20)$('#prompt').oninput=e=>{
    const title=e.target.value.trim();
    $('#verdict').textContent=!title?'请输入内容。':title.split(/\s+/)[0]==='/plan'?'命令分支，交给命令执行器。':'未识别命令，继续走普通提示入口。';
  };
}
function progress(){
  const total=document.documentElement.scrollHeight-window.innerHeight;
  $('progress').value=total?Math.min(1,window.scrollY/total):0;
  if(view==='path' && $('#compare') && $('#layers')){
    const i=['compare','layers'].filter(key=>$('#'+key).getBoundingClientRect().top<=175).length;
    $$('#global a').forEach((el,j)=>el.classList.toggle('sel',j===i));
  }
  const tabs=$$('.chapnav button');
  const active=(tabs.length && $('#quiz').getBoundingClientRect().top<window.innerHeight*.68)?tabs[tabs.length-1]:tabs.filter(b=>$('#'+b.dataset.to).getBoundingClientRect().top<=175).pop()||tabs[0];
  for(const b of tabs)b.classList.toggle('selected',b===active);
}
const focusNotes=[
  'filter 只保留工具指令。下一行检查数组是否为空，普通文字里写出工具名也不会自动触发调用。',
  '这里调用的是单个工具的 execute。它接收本次参数和执行上下文。即使进入了这个函数，也不能据此断定外部请求成功。',
  'return 把错误结果交还给调用方。这次准备工作到此结束，后面的工具函数不会运行。',
  'callId 来自原调用的 block.id。isError 另行记录成败，两者回答的是不同问题。',
  '触发异常就停止转换。本次提交的重复内容不会被静默合并。',
  'return decision 保留原检查的判断，后面的模式处理会被跳过。',
  '检查的是模型能否主动调用这个技能。只有通过后才会按名称读取技能内容。',
  'parent 指向父级，描述结果交给谁。这一行还没有交付实际结果。',
  '先把事件放进内存日志。紧跟的 data.append 是另一次调用。',
  '仅当转换得到消息时才加入列表。后面复制列表返回，避免外部直接改动缓存数组。',
  '带有 retire 标记的段落先被过滤，因此不会参加后续插值和拼接。',
  '检查每段文字去掉空白后是否还有内容。完全空白会触发下一行的异常。',
  '传入的是本次参数。下一行要求返回值严格等于 true，才能被归为可并行。',
  '指数增长先受上限约束。随机扰动后还会再检查一次上限。',
  '没有超时配置就把控制权交给下一层，调用方原来的取消信号仍然有效。',
  'create 负责向调度服务登记任务。时间规则和提示内容在下一行分别传入。',
  '把前后两份配置序列化再比较。两者相同就返回，不会执行后面的保存操作。',
  '先读服务能力声明再决定是否发起 listTools。这里没有实际调用外部工具。',
  '把传入的依赖编号逐个转换成团队任务编号，交给任务服务。',
  '这里的 undefined 表示没有识别到控制命令，不能由此推断整个 SDK 丢弃了这条消息。'
];
function practice(){
  return heading('Agent 实战','用深圳 AI 应用工程师岗位搜索，验证源码里的判断。')+
    '<article><h2>一次搜索，核对三件事</h2><table><tr><th>在运行记录里找什么</th><th>回到源码</th></tr>'+
    [[1,'模型真的发出了搜索指令吗？'],[2,'工具函数有没有被调用？'],[10,'搜索结果进入下一次请求了吗？']].map(([k,q])=>'<tr><td>'+q+'</td><td><a href="'+href('read',k)+'">'+topics[k-1].cn+' →</a></td></tr>').join('')+
    '</table><p>实战在现有本地工作台中运行。进入后选择「Agent 实战」，可以先回放案例，再使用本地配置发起查询。</p>'+
    (!location.pathname.startsWith('/learn/')?link(repo+'README.md','本地工作台启动说明'):'<a href="/">进入本地工作台 →</a>')+'</article>';
}
function closeMenu(){
  $('aside').classList.remove('open');
  $('#menu').setAttribute('aria-expanded','false');
}
function withDiagram(k,home=false){
  if(typeof diagram!=='function')return '';
  try{return diagram(k,home)}catch(error){console.error(error);return ''}
}
function readableCourse(k){
  const t=topics[k-1];
  const c=typeof lessons==='undefined'?null:lessons[k-1];
  return heading(t.name,c?c.title:t.q)+withDiagram(k)+'<article class="course"><p>'+esc(c?c.intro:t.why)+'</p>'+
    (c?c.parts.map(p=>'<section><h2>'+esc(p.h)+'</h2><p>'+esc(p.desc)+'</p>'+code(p)+'</section>').join(''):code(t))+
    '<p>部分互动内容未加载，已显示静态讲义。</p><a href="#path">返回学习路径</a></article>';
}
function display(route){
  try{render(route)}
  catch(error){
    console.error(error);
    const main=$('#main');
    if(view==='read'&&n){
      main.innerHTML=readableCourse(n);
      if(typeof bindDiagrams==='function')bindDiagrams();
    }else{
      main.innerHTML=heading('学习路径','部分互动内容未加载，请选择专题阅读。')+
        topics.map((t,i)=>'<p><a href="'+href('read',i+1)+'">'+id(i+1)+'　'+t.cn+'</a></p>').join('');
    }
    document.title=$('h1').textContent+' | Learn DeepSeek Harness';
  }
}
function render(route=location.hash||'#path'){
  clearInterval(timer);timer=null;
  const [key,slug]=route.slice(1).split('/');
  const k=topics.findIndex((_,i)=>id(i+1)===slug)+1;
  view=key==='practice'?'practice':key==='read'&&k?'read':'path';
  n=view==='read'?k:0;
  if((key==='compare'||key==='layers')&&k)selected=k;
  activeRoute=route;
  closeMenu();
  nav();
  $('#main').innerHTML=({path:map,read,practice})[view](topics[n-1])+
    '<footer>源码导读　·　DeepSeek Harness '+link(source.replace('/blob/','/tree/').slice(0,-1),sha.slice(0,8))+'<details><summary>源码许可 · MIT</summary><pre>'+esc(notice)+'</pre></details></footer>';
  if(typeof bindDiagrams==='function')bindDiagrams();
  if(view==='read')bindCourse();
  if(view==='path')bindMap();
  document.title=$('h1').textContent+' | Learn DeepSeek Harness';
}
// Render even when an embedded document cannot mutate its URL.
function navigate(route,restore=false){
  const [key,slug]=route.slice(1).split('/');
  const homeTarget=['path','compare','layers'].includes(key);
  if(view==='path'&&homeTarget&&!slug){
    closeMenu();
    activeRoute=route;
  }else display(route);
  const target=(homeTarget&&$('#'+key))||$('#main');
  if(restore && positions.has(route))window.scrollTo(0,positions.get(route));
  else if(homeTarget&&key!=='path'&&target)target.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
  if(!target)return;
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  progress();
}
// Also loaded without a DOM by the static HTML exporter.
if(typeof document!=='undefined'){
$('#menu').onclick=()=>{
  const opened=$('aside').classList.toggle('open');
  $('#menu').setAttribute('aria-expanded',String(opened));
  if(opened) ($('aside .current') || $('aside a')).focus();
};
$('#theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark');
  try{localStorage.setItem('learn-theme',dark?'dark':'light')}catch{}
};
try{if(localStorage.getItem('learn-theme')==='dark')document.documentElement.classList.add('dark')}catch{}
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('aside').classList.contains('open')){closeMenu();$('#menu').focus()}});
document.addEventListener('click',e=>{
  if(!e.target.closest('#menu,aside')||e.target.closest('aside a'))closeMenu();
  const a=e.target.closest('a[href^="#"]');
  if(!a || e.defaultPrevented || (e.button!=null && e.button!==0) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
  e.preventDefault();
  const route=a.getAttribute('href');
  positions.set(activeRoute,window.scrollY);
  if(route!==location.hash){
    try{window.history.pushState(null,'',route)}
    catch{try{location.hash=route}catch{}}
  }
  navigate(route);
});
function fromHistory(){
  const route=location.hash||'#path';
  if(activeRoute!==route)navigate(route,true);
}
window.addEventListener('popstate',fromHistory);
window.addEventListener('hashchange',fromHistory);
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',progress);
try{window.history.scrollRestoration='manual'}catch{}
display(location.hash||"#path");
if(/^#(compare|layers)/.test(activeRoute))navigate(activeRoute);
else progress();
}
