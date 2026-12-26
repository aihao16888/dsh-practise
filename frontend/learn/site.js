const groups=['工具与执行','计划与协调','会话与上下文','并发与恢复','插件与集成'];
const goals=['从单步返回追到工具调用与写回。','追踪状态变化、资源加载与委派边界。','分清日志、可见消息与请求上下文。','理解并发约束、失败重试与取消。','追踪插件、外部服务与应用入口。'];
const layers=[['入口与路由',[20,16]],['控制与协调',[1,5,6,8,19]],['消息与上下文',[9,10,11,12]],['工具管线',[2,3,4,7,13]],['恢复与集成',[14,15,17,18]]];
const sha='694d792285df923a7c11ae86cd107c66d8e082e8';
const root='https://github.com/deepseek-ai/deepseek-harness/';
const id=n=>'s'+String(n).padStart(2,'0');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const highlight=s=>esc(s).replace(/(\/\/.*)|('[^']*')|\b(await|const|return|let|if|else|function|throw|true|false|undefined|new|try|catch|export|break|null)\b/g,(a,b,c)=>'<span class="'+(b?'cm':c?'str':'kw')+'">'+a+'</span>');
const link=(url,t)=>`<a href="${url}" target="_blank" rel="noopener">${t} ↗</a>`;
const topicURL=n=>n===1 && typeof location!=='undefined' && /^https?:$/.test(location.protocol)
  ? '/first-run' : `#read/${id(n)}`;
const topicLink=(n,t)=>`<a href="#read/${id(n)}">${t}</a>`;
const footer=()=>`<footer>${link(root+'tree/'+sha,'DeepSeek Harness · '+sha.slice(0,8))}<details><summary>MIT 源码许可</summary><pre>${esc(notice)}</pre></details></footer>`;
function sampleLink(){
  if(typeof location==='undefined'||!/^https?:$/.test(location.protocol))return '';
  return '<a class="routeStart" href="/first-run">第一章 · 查得到启动命令，为什么跑不了自检？ →</a>';
}
function home(){
  return `<div class="landing">
    <section class="hero"><h1>Learn DeepSeek Harness</h1>
      <p>用 DeepSeek Harness SDK 开发自己的 Agent，从工具怎样参与决策开始。</p>
      <a class="primary" href="#path">进入学习路径 <span>→</span></a>${sampleLink()||'<a class="routeStart" href="#route">追踪一次 SDK 调用 →</a>'}
    </section>
    <section class="overview"><h2>框架里的数据怎样流动？</h2><p>实线表示调用或写入，虚线表示返回。</p>
      ${atlas()}
    </section>
    <section class="directory"><h2>五组机制，二十个专题</h2>
    ${groups.map((g,i)=>`<a class="domain g${i}" href="#group-${i+1}"><i></i><strong>${g}</strong><span>${goals[i]}</span><small>${id(4*i+1)} – ${id(4*i+4)}　→</small></a>`).join('')}</section>${footer()}</div>`;
}
function path(){
  const pairs=[
    [2,'tools.execute','接收一批指令，携带调度约束。','tool.execute','进入某个工具定义里的函数。'],
    [10,'messages','从当前可见记录派生对话消息。','toolHistory','单独读取工具历史，进入另一个字段。'],
    [15,'deadline','到期时发出取消信号。','await next()','等待下游返回，之后才能处理结果。'],
    [18,'listTools','发现当前连接提供的工具。','callTool','携带原始工具名和参数发起调用。']
  ];
  return `<div class="pathPage"><h1>学习路径</h1>${sampleLink()}<p class="lead">用 DeepSeek Harness SDK 搭一个能核对文档版本的 Agent。</p>
    ${buildBoard()}
    <h2>从一次查询到批量核对</h2>
    ${buildRoad()}
    ${delivery()}
    <h2 class="catalogTitle">专题索引</h2>
    ${groups.map((g,i)=>`<section class="band g${i}" id="group-${i+1}"><a href="${topicURL(i*4+1)}"><h2><i></i>${g} <span>→</span></h2><p>${goals[i]}</p></a>
    <div class="rail">${topics.slice(i*4,i*4+4).map((t,j)=>topicLink(4*i+j+1,`<small>${id(4*i+j+1)}</small> ${t.cn}`)).join('')}</div></section>`).join('')}
    <section class="module" id="compare"><h2>机制对照</h2><p>同一条链路上，两个相似的接口往往承担不同职责。</p>
    ${pairs.map(([k,a,b,c,d])=>topicLink(k,`<div class="pair"><div><code>${a}</code><p>${b}</p></div><div><code>${c}</code><p>${d}</p></div><small>${id(k)} ↗</small></div>`)).join('')}</section>
    <section id="layers" class="module"><h2>架构层</h2><p>按职责定位源码。一个模块可以参与多个阶段。</p>
    ${layers.map(([name,ks],i)=>`<div class="layer g${i}"><strong>${name}</strong><div>${ks.map(k=>topicLink(k,topics[k-1].cn)).join('')}</div></div>`).join('')}</section>
    ${footer()}</div>`;
}
function showContents(dest){
  return dest!=='#home';
}
function sidebar(n,mode='learn'){
  return '<a class="catalogHome" href="#path">学习路径</a>'+(trailReturn&&n?`<a class="resumeTrail" href="${trailUrl(trailReturn.scenario,trailReturn.step)}">← 回到主线 · 第 ${trailReturn.step+1} 步</a>`:'')+groups.map((name,i)=>`<section class="g${i}"><a class="group" href="#group-${i+1}"><i></i>${name}</a>${topics.slice(i*4,i*4+4).map((t,j)=>{
    const k=i*4+j+1;
    return `<a class="item" href="${topicURL(k)}" ${k===n&&mode!=='hooks'?'aria-current="page"':''} title="${t.name}"><small>${id(k)}</small>${t.cn}</a>`+(k===3?`<a class="item hookItem" href="#read/s03/hooks" ${n===3&&mode==='hooks'?'aria-current="page"':''}><small>↳</small>执行钩子</a>`:'');
  }).join('')}</section>`).join('');
}
const state=new Map();
if(typeof document!=='undefined'){
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const main=$('main'),menu=$('#menu'),side=$('aside');
  let timer,active='',current=0;
  function stop(){
    clearInterval(timer);timer=null;
    const b=$('[data-go="play"]');if(b)b.textContent='播放';
  }
  function controls(n,v,i){
    const el=$('.trace'),rows=steps(n,v);
    i=Math.max(0,Math.min(rows.length-1,i));
    state.set(n,[v,i]);
    if(+el.dataset.mode!==v){
      el.dataset.mode=v;
      $('.example').innerHTML=example(n,v);
      $('.sequence').innerHTML=sequence(n,v,i);
      $$('[data-mode-button]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.modeButton===v)));
    }
    el.dataset.step=i;
    $$('.seq [data-row]').forEach(e=>e.setAttribute('aria-pressed',String(+e.dataset.row===i)));
    $('.detail').innerHTML=detail(n,v,i);
    $('[data-go="-1"]').disabled=!i;
    $('[data-go="1"]').disabled=i===rows.length-1;
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const row=$('.seq [aria-pressed=true]'),wire=row.querySelector('.wire');
      const svg='http://www.w3.org/2000/svg';
      const bead=document.createElementNS(svg,'circle'),motion=document.createElementNS(svg,'animateMotion');
      bead.setAttribute('r','4.5');bead.setAttribute('fill','currentColor');
      motion.setAttribute('path',wire.getAttribute('d'));motion.setAttribute('dur','0.65s');motion.setAttribute('begin','indefinite');
      bead.append(motion);row.append(bead);
      if(motion.beginElement){motion.beginElement();setTimeout(()=>bead.remove(),660)}
      else bead.remove();
    }
    if(i===rows.length-1)stop();
  }
  function scrollRow(){
    const g=$('.seq [aria-pressed=true]'),r=g.getBoundingClientRect();
    const canvas=$('.scrollGraph'),op=g.querySelector('.op').getBoundingClientRect();
    if(canvas.scrollWidth>canvas.clientWidth)canvas.scrollLeft+=op.x+op.width/2-canvas.getBoundingClientRect().x-canvas.clientWidth/2;
    if(r.top<105||r.bottom>window.innerHeight-$('.follow').offsetHeight-10)g.scrollIntoView({block:'center'});
  }
  function move(by){
    const [v,i]=state.get(current);
    controls(current,v,i+by);scrollRow();
  }
  function adjust(){
    const total=document.documentElement.scrollHeight-window.innerHeight;
    $('progress').value=total>0?window.scrollY/total:0;
    let target=current?'#path':active==='#home'?'#home':active==='#route'?'#route':'#path';
    for(const key of ['#compare','#layers'])if($(key)&&$(key).getBoundingClientRect().top<=145)target=key;
    $$('header nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')===target));
  }
  function close(){side.classList.remove('open');menu.setAttribute('aria-expanded','false')}
  let epoch=0;
  async function render(hash,top){
    const sameTrail=active==='#route'&&hash.startsWith('#route');
    const ticket=++epoch;
    const mode=hash.split('/')[2]||'learn';
    stop();close();
    const saved=side.scrollTop;
    let dest=hash.split('/')[0],n=Number((hash.match(/^#read\/s(\d\d)(?:\/(?:learn|simulate|source|explore|hooks))?$/)||[])[1]);
    current=topics[n-1]&&(mode!=='hooks'||n===3)?n:0;
    if(!current&&!/^#(path|route|layers|compare|group-[1-5])$/.test(dest))dest='#home';
    active=dest;
    const title=current?topics[current-1].name:dest==='#home'?'':dest==='#route'?'SDK 主线':'学习路径';
    let html;
    try{
      if(current&&!lessons[current-1]){
        main.innerHTML='<p class="paragraph">正在读取本课…</p>';
        await loadChapter(n);
        if(ticket!==epoch)return;
      }
      if(dest==='#route'){
        const [,key,num]=hash.split('/');
        const scenario=Object.hasOwn(trailCases,key)?key:'lookup';
        const step=/^\d+$/.test(num)&&Number(num)<walkthrough(scenario).length?Number(num):0;
        trailReturn={scenario,step};
        html=routeView(scenario,step);
      }else{
        if(!current)trailReturn=null;
        html=current?lesson(current,false,mode):dest==='#home'?home():path();
      }
    }
    catch(err){
      if(ticket!==epoch)return;
      console.error(err);
      const picker=location.protocol==='file:'&&!lessons[n-1]?
        '<label>选择本地 course 目录（仅读取课程文件）<input type="file" webkitdirectory multiple></label>':'';
      html='<h1>暂时无法读取本课</h1><p>'+esc(err.message)+'</p>'+picker+'<p><a href="#path">返回学习路径</a></p>';
    }
    main.innerHTML=html;
    if(topicURL(1)==='/first-run'){
      main.querySelectorAll('a[href="#read/s01"]').forEach(a=>a.href=topicURL(1));
    }
    const contents=showContents(dest);
    document.body.classList.toggle('reading',contents);
    side.innerHTML=contents?sidebar(current,mode):'';
    side.scrollTop=dest==='#path'?0:saved;
    revealActive();
    if(current&&$('.trace'))controls(current,...(state.get(current)||[0,0]));
    document.title=(title?title+' | ':'')+'Learn DeepSeek Harness';
    if(sameTrail)$('.trailStep a:last-child')?.focus({preventScroll:true});
    else main.focus({preventScroll:true});
    const section=!current&&/^#(compare|layers|group-[1-5])$/.test(dest)?$(dest):null;
    if(typeof top==='number')window.scrollTo(0,top);
    else if(sameTrail){
      const el=$('.trailStep'),pos=el?.getBoundingClientRect().top;
      if(el&&(pos<document.querySelector('header').offsetHeight||pos>innerHeight-220))el.scrollIntoView({block:'start'});
    }
    else if(section)section.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
    adjust();
  }
  main.addEventListener('change',e=>{
    if(!e.target.matches('input[webkitdirectory]'))return;
    localFiles.clear();
    for(const f of e.target.files){
      const rel=f.webkitRelativePath.split('/').slice(1).join('/');
      if(/^s\d\d\/(README\.md|source\.json|simulation\.json)$/.test(rel))localFiles.set(rel,f);
    }
    render(location.hash);
  });
  function navigate(route){
    try{
      history.replaceState({top:window.scrollY},'',location.href);
      if(location.hash!==route)history.pushState({},'',route);
    }catch{try{location.hash=route}catch{}}
    return render(route);
  }
  const toggleTheme=()=>{
    const dark=document.documentElement.classList.toggle('dark');
    try{localStorage.setItem('learn-theme',dark?'dark':'light')}catch{}
  };
  try{if(localStorage.getItem('learn-theme')==='dark')document.documentElement.classList.add('dark')}catch{}
  $('#theme').onclick=toggleTheme;
  function revealActive(){
    const a=side.querySelector('[aria-current]');
    if(!a||!side.clientHeight)return;
    if(a.offsetTop<side.scrollTop||a.offsetTop+a.offsetHeight>side.scrollTop+side.clientHeight)
      side.scrollTop=Math.max(0,a.offsetTop-95);
  }
  window.addEventListener('resize',revealActive);
  menu.onclick=()=>{
    const open=side.classList.toggle('open');
    menu.setAttribute('aria-expanded',String(open));
    if(open){
      revealActive();
      (side.querySelector('[aria-current]')||side.querySelector('a'))?.focus({preventScroll:true});
    }
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(side.classList.contains('open'))menu.focus();close();stop()}
    if(e.target.closest('[data-row]')&&['Enter',' '].includes(e.key)){
      e.preventDefault();e.target.closest('[data-row]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  });
  document.addEventListener('click',async e=>{
    if(!e.target.closest('aside,#menu'))close();
    const a=e.target.closest('a[href^="#"]');
    if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
      e.preventDefault();navigate(a.getAttribute('href'));return;
    }
    const b=e.target.closest('button,[data-row]');
    if(b?.dataset.change){
      const board=b.closest('.buildBoard');
      const args={...board.dataset,[b.dataset.change]:b.dataset.value};
      const stage=Number(args.stage);
      const host=board.parentElement;
      board.outerHTML=buildBoard(stage,args.doc,stage<3?'pre':args.policy);
      const updated=host.querySelector('.buildBoard');
      updated.querySelector('button[data-change="'+b.dataset.change+'"][aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if(!b||!current)return;
    if(b.dataset.handoff){
      const panel=b.closest('.handoff');
      panel.outerHTML=handoff(b.dataset.handoff);
      $('.handoff button').focus({preventScroll:true});
      return;
    }
    const d=b.dataset,[v,i]=state.get(current)||[0,0];
    if(d.go==='play'){
      if(timer){stop();return}
      controls(current,v,0);scrollRow();b.textContent='暂停';
      timer=setInterval(()=>move(1),1450);return;
    }
    stop();
    if('lab' in d){changeLab(b);return}
    if('symbols' in d){
      useSymbols=d.symbols==='1';
      $$('[data-symbols]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      $('.sequence').innerHTML=sequence(current,v,i);
      $('.detail').innerHTML=detail(current,v,i);
    }
    if('row' in d){controls(current,v,+d.row);scrollRow()}
    if('modeButton' in d){
      const next=+d.modeButton;
      const aa=steps(current,v),bb=steps(current,next);
      let first=bb.findIndex((r,j)=>!aa[j]||aa[j].label!==r.label||aa[j].line!==r.line);
      if(first<0)first=next===v?0:bb.length-1;
      controls(current,next,first);scrollRow();
    }
    if(d.go)move(+d.go);
    if(b.classList.contains('scale')){
      const large=$('.trace').classList.toggle('large');b.textContent=large?'还原':'放大';b.setAttribute('aria-pressed',String(large));
    }
    if('source' in d){
      if($('.trace'))await navigate(chapterUrl(current,'source'));
      const f=$('figure[data-part="'+d.source+'"]');
      if(!f)return;
      f.closest('details').open=true;
      f.querySelectorAll('.line').forEach(row=>row.classList.toggle('hit',row.dataset.line===d.line));
      const row=f.querySelector('.hit');
      row.tabIndex=-1;row.focus({preventScroll:true});
      row.scrollIntoView({block:'center'});
    }
    if('answer' in d){
      const c=lessons[current-1];
      $$('.quiz button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
      $('.quiz [role="status"]').textContent=(+d.answer===c.correct?'正确。':'再看一下条件。')+c.why;
    }
  });
  let lastHash=location.hash;
  window.addEventListener('popstate',e=>{lastHash=location.hash;render(lastHash,e.state?.top)});
  window.addEventListener('hashchange',()=>{if(location.hash!==lastHash){lastHash=location.hash;render(lastHash)}});
  window.addEventListener('scroll',adjust,{passive:true});
  window.addEventListener('resize',adjust);
  try{history.scrollRestoration='manual'}catch{}
  render(location.hash);
}
