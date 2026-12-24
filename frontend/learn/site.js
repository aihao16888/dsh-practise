const groups=['工具与执行','计划与协调','会话与上下文','并发与恢复','插件与集成'];
const goals=['从单步返回追到工具调用与写回。','追踪状态变化、资源加载与委派边界。','分清日志、可见消息与请求上下文。','理解并发约束、失败重试与取消。','追踪插件、外部服务与应用入口。'];
const layers=[['入口与路由',[20,16]],['控制与协调',[1,5,6,8,19]],['消息与上下文',[9,10,11,12]],['工具管线',[2,3,4,7,13]],['恢复与集成',[14,15,17,18]]];
const sha='694d792285df923a7c11ae86cd107c66d8e082e8';
const root='https://github.com/deepseek-ai/deepseek-harness/';
const id=n=>'s'+String(n).padStart(2,'0');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const highlight=s=>esc(s).replace(/(\/\/.*)|('[^']*')|\b(await|const|return|let|if|else|function|throw|true|false|undefined|new|try|catch|export|break|null)\b/g,(a,b,c)=>'<span class="'+(b?'cm':c?'str':'kw')+'">'+a+'</span>');
const link=(url,t)=>`<a href="${url}" target="_blank" rel="noopener">${t} ↗</a>`;
const topicLink=(n,t)=>`<a href="#read/${id(n)}">${t}</a>`;
const footer=()=>`<footer>${link(root+'tree/'+sha,'DeepSeek Harness · '+sha.slice(0,8))}<details><summary>MIT 源码许可</summary><pre>${esc(notice)}</pre></details></footer>`;
function home(){
  return `<div class="landing">
    <section class="hero"><h1>Learn DeepSeek Harness</h1>
      <p>从模块关系到一行源码，读懂智能体框架的运行机制。</p>
      <a class="primary" href="#path">进入学习路径 <span>→</span></a>
    </section>
    <section class="overview"><h2>框架里的数据怎样流动？</h2><p>实线跟踪调用与写入，虚线跟踪返回值。选择模块，打开对应源码专题。</p>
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
  return `<div class="pathPage"><h1>学习路径</h1><p class="lead">从任意专题进入。序号表示阅读顺序，架构层按模块职责分类。</p>
    ${groups.map((g,i)=>`<section class="band g${i}" id="group-${i+1}"><a href="#read/${id(i*4+1)}"><h2><i></i>${g} <span>→</span></h2><p>${goals[i]}</p></a>
    <div class="rail">${topics.slice(i*4,i*4+4).map((t,j)=>topicLink(4*i+j+1,`<small>${id(4*i+j+1)}</small> ${t.cn}`)).join('')}</div></section>`).join('')}
    <section class="module" id="compare"><h2>机制对照</h2><p>同一条链路上，两个相似的接口往往承担不同职责。</p>
    ${pairs.map(([k,a,b,c,d])=>topicLink(k,`<div class="pair"><div><code>${a}</code><p>${b}</p></div><div><code>${c}</code><p>${d}</p></div><small>${id(k)} ↗</small></div>`)).join('')}</section>
    <section id="layers" class="module"><h2>架构层</h2><p>按职责定位源码。一个模块可以参与多个阶段。</p>
    ${layers.map(([name,ks],i)=>`<div class="layer g${i}"><strong>${name}</strong><div>${ks.map(k=>topicLink(k,topics[k-1].cn)).join('')}</div></div>`).join('')}</section>
    ${footer()}</div>`;
}
function sidebar(n){
  return groups.map((name,i)=>`<section class="g${i}"><a class="group" href="#group-${i+1}"><i></i>${name}</a>${topics.slice(i*4,i*4+4).map((t,j)=>{
    const k=i*4+j+1;
    return `<a class="item" href="#read/${id(k)}" ${k===n?'aria-current="page"':''}><small>${id(k)}</small>${t.name}</a>`;
  }).join('')}</section>`).join('');
}
function code(p,idx){
  return `<figure data-part="${idx}"><figcaption>${link(root+'blob/'+sha+'/'+p.path+'#L'+p.start+'-L'+p.end,p.path+'　L'+p.start+'–'+p.end)}</figcaption><div class="listing">${p.code.map((s,i)=>`<div class="line ${i+p.start===p.focus?'hit':''}" data-line="${i+p.start}"><b>${i+p.start}</b><code>${highlight(s)}</code></div>`).join('')}</div></figure>`;
}
function design(g){
  return `<section class="design"><h2>${esc(g.title)}</h2>
    <div class="choices"><div><h3>如果省掉这一步</h3><p>${esc(g.risk)}</p></div>
    <div><h3>框架的做法与取舍</h3><p>${esc(g.choice)}</p></div></div></section>`;
}
// Keep the source intact. Explanations reference line numbers in the pinned excerpt.
function annotatedPart(p,j,g){
  const entries=Object.entries(g.gloss).filter(([line])=>line>=p.start && line<=p.end);
  const annotations=entries.map(([line,[token,meaning]])=>{
    const raw=p.code[line-p.start].trim();
    const at=raw.indexOf(token);
    const sample=esc(raw.slice(0,at))+'<mark>'+esc(token)+'</mark>'+esc(raw.slice(at+token.length));
    return `<div class="translation" data-gloss="${line}"><div class="sample"><small>L${line}</small><code>${sample}</code></div><p>${esc(meaning)}</p></div>`;
  }).join('');
  return `<section class="part"><h3><small>${String(j+1).padStart(2,'0')}</small>${esc(p.h)}</h3>
    <p>${esc(p.desc)}</p><div class="translations">${annotations}</div>
    <details class="excerpt"><summary>查看源码上下文　<code>${esc(p.path.split('/').pop())} · L${p.start}–${p.end}</code></summary>${code(p,j)}</details>
  </section>`;
}
function basics(){
  return `<details class="basics"><summary>第一次读 TypeScript？先认这几个记号</summary>
    <dl>
      <dt><code>const n = list.length</code></dt><dd>把列表当前的长度记作 n。单个等号用来赋值，点号用来取属性。</dd>
      <dt><code>if (n === 0) return</code></dt><dd>如果长度严格等于零，就离开当前函数。调用它的外层仍然能继续。</dd>
      <dt><code>items.filter(x =&gt; x.ok)</code></dt><dd>依次把每一项叫作 x，箭头右边给出筛选条件。新列表只留下满足条件的项。</dd>
      <dt><code>const n: number = 3</code></dt><dd>变量名后的冒号声明类型，供开发时检查。这里真正保存的是 3。</dd>
      <dt><code>{ count: n }</code></dt><dd>对象中的冒号把字段名和值配在一起。若 n 为 3，这个对象的 count 字段就是 3。</dd>
      <dt><code>await read()</code></dt><dd>调用读取函数，当前异步函数等到结果才往下走。等待期间其他工作可以继续。</dd>
    </dl></details>`;
}
function lesson(n,plain=false){
  const topic=topics[n-1],g=teaching[n-1],c=lessons[n-1],s=state.get(n)||[0,0];
  const prev=n>1?topicLink(n-1,'← 上一篇　'+topics[n-2].cn):'';
  const next=n<20?topicLink(n+1,'下一篇　'+topics[n].cn+' →'):'';
  return `<article class="lesson"><div class="crumb"><a href="#path">学习路径</a>　/　<a href="#group-${Math.ceil(n/4)}">${groups[Math.floor((n-1)/4)]}</a>　/　${id(n)}</div>
    <h1>${topic.name} <span>${topic.cn}</span></h1><div class="opening"><h2>${esc(g.question)}</h2><p>${esc(g.hook)}</p></div>
    ${traceView(n,...s)}
    <p class="hint">${plain?'默认分支按照源码推演。':'点箭头读解释，点文件行号查看原文。切换标注可对照源码名称。'} 图中只画所选路径，示例用于说明逻辑。</p>
    ${design(g)}
    ${inset(n)}
    <h2>读懂关键代码</h2>
    ${basics()}
    ${c.parts.map((p,j)=>annotatedPart(p,j,g)).join('')}
    <section class="quiz"><h2>检查理解</h2><p>${esc(c.q)}</p>${plain?`<details><summary>查看答案</summary>${c.options[c.correct]}。${c.why}</details>`:
    c.options.map((op,i)=>`<button data-answer="${i}">${esc(op)}</button>`).join('')+'<p role="status"></p>'}</section>
    <div class="pager">${prev}${next?'<span>'+next+'</span>':''}</div></article>${footer()}`;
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
    let target=current?'#path':active==='#home'?'#home':'#path';
    for(const key of ['#compare','#layers'])if($(key)&&$(key).getBoundingClientRect().top<=145)target=key;
    $$('nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')===target));
  }
  function close(){side.classList.remove('open');menu.setAttribute('aria-expanded','false')}
  function render(hash,top){
    stop();close();
    const saved=side.scrollTop;
    let dest=hash.split('/')[0],n=Number((hash.match(/^#read\/s(\d\d)$/)||[])[1]);
    current=topics[n-1]?n:0;
    if(!current&&!/^#(path|layers|compare|group-[1-5])$/.test(dest))dest='#home';
    active=dest;
    const title=current?topics[current-1].name:dest==='#home'?'':'学习路径';
    let html;
    try{html=current?lesson(current):dest==='#home'?home():path()}
    catch(err){
      console.error(err);
      const first=current&&lessons[current-1];
      html=first?'<h1>'+title+'</h1>'+first.parts.map((p,j)=>'<p>'+esc(p.desc)+'</p>'+code(p,j)).join(''):
       '<h1>学习路径</h1>'+topics.map((t,j)=>'<p>'+topicLink(j+1,t.cn)+'</p>').join('');
    }
    main.innerHTML=html;
    document.body.classList.toggle('reading',!!current);
    side.innerHTML=current?sidebar(current):'';
    if(current){
      side.scrollTop=saved;
      const a=$('aside [aria-current]');
      if(a.offsetTop<saved||a.offsetTop+a.offsetHeight>saved+side.clientHeight)side.scrollTop=Math.max(0,a.offsetTop-95);
      if($('.trace'))controls(current,...(state.get(current)||[0,0]));
    }
    document.title=(title?title+' | ':'')+'Learn DeepSeek Harness';
    main.focus({preventScroll:true});
    const section=!current&&/^#(compare|layers|group-[1-5])$/.test(dest)?$(dest):null;
    if(typeof top==='number')window.scrollTo(0,top);
    else if(section)section.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
    adjust();
  }
  function navigate(route){
    try{
      history.replaceState({top:window.scrollY},'',location.href);
      if(location.hash!==route)history.pushState({},'',route);
    }catch{try{location.hash=route}catch{}}
    render(route);
  }
  const toggleTheme=()=>{
    const dark=document.documentElement.classList.toggle('dark');
    try{localStorage.setItem('learn-theme',dark?'dark':'light')}catch{}
  };
  try{if(localStorage.getItem('learn-theme')==='dark')document.documentElement.classList.add('dark')}catch{}
  $('#theme').onclick=toggleTheme;
  menu.onclick=()=>menu.setAttribute('aria-expanded',String(side.classList.toggle('open')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){close();stop()}
    if(e.target.closest('[data-row]')&&['Enter',' '].includes(e.key)){
      e.preventDefault();e.target.closest('[data-row]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('aside,#menu'))close();
    const a=e.target.closest('a[href^="#"]');
    if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
      e.preventDefault();navigate(a.getAttribute('href'));return;
    }
    const b=e.target.closest('button,[data-row]');
    if(!b||!current)return;
    const d=b.dataset,[v,i]=state.get(current)||[0,0];
    if(d.go==='play'){
      if(timer){stop();return}
      controls(current,v,0);scrollRow();b.textContent='暂停';
      timer=setInterval(()=>move(1),1450);return;
    }
    stop();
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
      const f=$('figure[data-part="'+d.source+'"]');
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
