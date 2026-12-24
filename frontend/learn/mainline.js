// Rendering only. The course owns the trace, examples and source locations.
const trailUrl=(scenario='lookup',step=0)=>'#route/'+scenario+'/'+step;
let trailReturn=null;
function routePick(n){
  const key=trailReturn?.scenario||'lookup', frames=walkthrough(key);
  if(trailReturn&&frames[trailReturn.step]?.chapter===n)return trailUrl(key,trailReturn.step);
  const i=frames.findIndex(f=>f.chapter===n);
  return i>=0?trailUrl(key,i):trailUrl('lookup',walkthrough('lookup').findIndex(f=>f.chapter===n));
}
function routeCard(){
  return `<a class="trailCard" href="${trailUrl()}"><div><b>跟一次 SDK 调用走完六章</b><p>查到的版本号，怎样变成模型下一次回答的依据？</p></div><span>开始推演 →</span></a>`;
}
function routeDiagram(frames,selected,scenario,plain){
  const labels=['应用与 SDK','框架','模型','工具','会话'];
  const x=i=>55+i*90, y=i=>75+i*41, h=y(frames.length)-9;
  const heads=labels.map((label,i)=>`<path d="M${x(i)} 41V${h-5}" class="life"/>
    <text x="${x(i)}" y="29" class="laneHead">${label}</text>`).join('');
  const lines=frames.map(({from,to,action},i)=>{
    const active=selected===i, color=active?'blue':i<selected?'teal':'muted',a=x(from),b=x(to);
    const d=a===b?`M${a} -8h26v18H${a+4}`:`M${a} 10H${b+(b>a?-4:4)}`;
    const tx=a===b?a+77:(a+b)/2, labelW=action.length*12.5+10;
    const row=`<g transform="translate(0 ${y(i)})" style="color:var(--${color})">
      <rect class="arrowTap" x="5" y="-23" width="460" height="39" rx="7" fill="${active?'var(--blue)':'transparent'}" fill-opacity=".09"/>
      <text x="18" y="4" class="routeNum">${i+1}</text>
      ${wire('trail',d,color)}<circle cx="${a}" cy="${a===b?-8:10}" r="3" fill="currentColor"/>
      <rect x="${tx-labelW/2}" y="-15" width="${labelW}" height="20" fill="var(--paper)" rx="5"/>
      <text x="${tx}" y="0">${action}</text></g>`;
    return plain?row:`<a href="${trailUrl(scenario,i)}" aria-label="第 ${i+1} 步 ${action}" ${active?'aria-current="step"':''}>${row}</a>`;
  }).join('');
  return `<svg class="trailSVG" viewBox="0 0 470 ${h}" aria-label="一次调用里的消息流向" role="group">${marker('trail',['muted','teal','blue'])}${heads}${lines}</svg>`;
}
function routeSource(key){
  const {path,start,code,focus,note}=trailSources[key];
  const end=start+code.length-1, filename=path.split('/').pop();
  return `<details class="proof"><summary>${esc(note)} <code>${filename} · L${focus}</code></summary>
    <div class="listing">${code.map((line,j)=>`<div class="line ${start+j===focus?'hit':''}"><b>${start+j}</b><code>${highlight(line)}</code></div>`).join('')}</div>
    ${link(root+'blob/'+sha+'/'+path+'#L'+start+'-L'+end,path+' · 694d7922')}</details>`;
}
function trailFrame(f,plain){
  return `<section class="frame"><small>${id(f.chapter)} · ${topics[f.chapter-1].cn}</small>
    <h2>${f.title}</h2><p>${rich(f.why)}</p>
    <div class="delta">${f.data.map(([k,v])=>`<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>
    <p class="owner"><b>应用端要做什么</b>　${rich(f.owner)}</p>
    ${f.refs.map(routeSource).join('')}
    ${topicLink(f.chapter,'读这一章的机制 →')}</section>`;
}
function routeView(scenario='lookup',step=0,plain=false){
  const all=walkthrough(scenario),f=all[step];
  const jump=(i,label)=>i<0||i>=all.length?`<span>${label}</span>`:`<a href="${trailUrl(scenario,i)}">${label}</a>`;
  const picker=Object.entries(trailCases).map(([k,v])=>{
    const match=walkthrough(k).findIndex(x=>x.key===f.key);
    return `<a href="${trailUrl(k,Math.max(0,match))}" ${k===scenario?'aria-current="page"':''}>${v.label}</a>`;
  }).join('');
  const steps=`<div class="trailStep">${jump(step-1,'← 上一步')}<small>${step+1} / ${all.length}</small>${step===all.length-1?jump(0,'回到开头 ↺'):jump(step+1,'下一步 →')}</div>`;
  return `<article class="trailPage">
    <div class="crumb"><a href="#path">学习路径</a>　/　SDK 调用主线　·　源码推演</div>
    <h1>一次调用，模型会被问几次？</h1>
    <p>${trailCases[scenario].question}　<span>文档与工具为虚构示例，未连接业务系统。</span></p>
    ${plain?'':`<nav class="trailChoices" aria-label="改变查询条件">${picker}</nav>`}
    <div class="trailGrid"><div class="trailLeft"><div class="paper">${routeDiagram(all,step,scenario,plain)}</div>
    <div class="numbers"><span>SDK 调用 <b>1</b></span><span>模型请求 <b>${f.requests}</b></span><span>业务读取 <b>${f.reads}</b></span></div></div>
    <div class="trailRight">${plain?all.map(row=>trailFrame(row,true)).join(''):steps+trailFrame(f,false)}</div></div>
    <h2>模型真正多看到了什么？</h2><p>只比较本例涉及的消息，隐藏系统提示和运行时上下文。下图展示整条路径的请求快照。</p>
    <div class="snapshots">${all.at(-1).requestsData.map((items,j)=>`<section><h3>第 ${j+1} 次请求</h3>${items.map(([who,what],k)=>`<div class="${j&&k?'fresh':''}"><b>${who}</b><span>${esc(what)}</span></div>`).join('')}</section>`).join('')}
    ${all.at(-1).requests===1?'<section><h3>没有第二次请求</h3><p>本例的信息已齐，模型直接回答。框架仍会核对是否有待处理消息。</p></section>':''}</div>
    <h2>把这条链路用在自己的 Agent 里</h2>
    <div class="decisions">${trailDecisions.map(([name,detail,ids])=>`<section><h3>${name}</h3><p>${detail}</p>${ids.map(i=>topicLink(i,topics[i-1].cn+' ↗')).join('')}</section>`).join('')}</div>
    <p class="simNote">只展示普通输入、单轮、无重试的教学情境。模型的选择和答复由示例设定。各步按因果关系排列，未测量网络时序。下方可以逐章深读。</p>
    <div class="rail trailChapters">${[20,1,2,4,9,10].map(i=>topicLink(i,topics[i-1].cn)).join('')}</div>
    </article>${footer()}`;
}
