// Four views share a lesson, hash navigation and the selected branch.
const modes={learn:'学习',simulate:'模拟',source:'源码分析',explore:'深入探索'};
const chapterUrl=(n,mode)=>'#read/'+id(n)+(mode==='learn'?'':'/'+mode);
const nextMode=(n,mode,label)=>`<a class="nextMode" href="${chapterUrl(n,mode)}">${label} →</a>`;
function lesson(n,plain=false,mode='learn'){
  if(n===3&&mode==='hooks')return `<article class="lesson"><div class="crumb"><a href="#path">学习路径</a>　/　执行钩子</div><h1>Hooks <span>执行钩子</span></h1>${hooksLesson()}<div class="pager"><a href="#read/s03">← 上一篇　权限</a><a href="#read/s04">下一篇　结果回写 →</a></div></article>${footer()}`;
  const topic=topics[n-1],g=teaching[n-1],c=lessons[n-1];
  const tabs=Object.entries(modes).map(([key,title])=>`<a href="${chapterUrl(n,key)}" ${mode===key?'aria-current="page"':''}>${title}</a>`).join('');
  const index=buildIndex(n);
  function adjacent(offset,label){
    const row=buildSteps[index+offset];
    return row?`<a href="${buildUrl(row[0])}">${label}　${row[1]}</a>`:'';
  }
  const panels={
    learn:()=>learnView(n,g,plain),
    simulate:()=>simulationView(n,plain),
    source:()=>sourceView(n,g,c,plain),
    explore:()=>exploreView(n,g,c,plain)
  };
  return `<article class="lesson">
    <div class="crumb"><a href="#path">学习路径</a>　/　<a href="#group-${Math.ceil(n/4)}">${groups[Math.floor((n-1)/4)]}</a>　/　${id(n)}</div>
    <h1>${topic.name} <span>${topic.cn}</span></h1>
    ${plain?Object.keys(panels).map(k=>panels[k]()).join(''):`<nav class="modes" aria-label="课内阅读">${tabs}</nav>${panels[mode]()}`}
    <div class="pager">${adjacent(-1,'← 上一篇')}<span>${adjacent(1,'下一篇 →')}</span></div></article>${footer()}`;
}
function learnView(n,g,plain){
  const go=[20,1,2,4,9,10].includes(n)&&!plain?`<a class="trailBack" href="${routePick(n)}">在 SDK 主线中看这一步 →</a>`:'';
  const body=n===1&&!plain
    ?g.learn.split('<!-- graphic -->').map(part=>articleText(n,part)).join(handoff()+chapterPicture(n))
    :articleText(n,g.learn);
  const board=!plain&&[2,3,4].includes(n)?buildBoard(buildIndex(n),'乙'):'';
  return '<div class="articleCopy">'+body+'</div>'+board+(n===20?delivery():'')+progression(n)+go+
    (plain?'':nextMode(n,'simulate',n===1?'再试一组条件，比较三种策略':'换个条件，看看路径如何改变'));
}
function simulationView(n,plain){
  return `${n===1?labView(plain):''}
    <h2>${esc(traces[n-1].title)}</h2>
    <p class="simNote">按源码选段推演，省略未选分支。${plain?'下图为默认分支。':'切换条件后，图会选中首个变化点。点击文件行号可对照原文。'}</p>
    ${traceView(n,...(state.get(n)||[0,0]))}
    ${plain?'':nextMode(n,'source','对照当前步骤的 TypeScript')}`;
}
function sourceView(n,g,c,plain){
  const [v,i]=state.get(n)||[0,0],row=steps(n,v)[i];
  return `<h2>读懂关键代码</h2><p class="simNote">DeepSeek Harness · 694d7922　高亮语句下方有中文读法，展开选段可查看对应文件。</p>
    ${plain?'':`<div class="sourceFocus"><span>${esc(traces[n-1].scenarios[v].name)}　/　${esc(row.action)}</span>
       <button class="jump" data-source="${row.idx}" data-line="${row.line}">${row.part.path.split('/').pop()} · L${row.line} ↓</button></div>`}
    ${basics()}${c.parts.map((p,j)=>annotatedPart(p,j)).join('')}
    ${plain?'':nextMode(n,'explore','检验这个设计的边界')}`;
}
function exploreView(n,g,c,plain){
  const [question,...answer]=g.challenge.replace(/^## [^\n]*\n+/,'').split(/\n\n+/);
  return `<div class="articleCopy">${articleText(n,g.explore)}</div>
    ${[13,15,18].includes(n)?'':inset(n)}
    <section class="challenge"><h3>换个条件</h3><p>${rich(question)}</p><details><summary>查看推导</summary>${articleText(n,answer.join('\n\n'))}</details></section>
    <section class="quiz"><h2>检查理解</h2><p>${esc(c.q)}</p>${plain?`<details><summary>查看答案</summary>${esc(c.options[c.correct])}。${esc(c.why)}</details>`:
    c.options.map((op,i)=>`<button data-answer="${i}">${esc(op)}</button>`).join('')+'<p role="status"></p>'}</section>`;
}
