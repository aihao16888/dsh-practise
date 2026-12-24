// Four views share a lesson, hash navigation and the selected branch.
const modes={learn:'学习',simulate:'模拟',source:'源码分析',explore:'深入探索'};
const chapterUrl=(n,mode)=>'#read/'+id(n)+(mode==='learn'?'':'/'+mode);
const nextMode=(n,mode,label)=>`<a class="nextMode" href="${chapterUrl(n,mode)}">${label} →</a>`;
function lesson(n,plain=false,mode='learn'){
  const topic=topics[n-1],g=teaching[n-1],c=lessons[n-1];
  const tabs=Object.entries(modes).map(([key,title])=>`<a href="${chapterUrl(n,key)}" ${mode===key?'aria-current="page"':''}>${title}</a>`).join('');
  const prev=n>1?topicLink(n-1,'← 上一篇　'+topics[n-2].cn):'';
  const next=n<topics.length?topicLink(n+1,'下一篇　'+topics[n].cn+' →'):'';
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
    <div class="pager">${prev}${next?'<span>'+next+'</span>':''}</div></article>${footer()}`;
}
function learnView(n,g,plain){
  const intro=`<div class="opening"><h2>${esc(g.question)}</h2><p>${esc(g.hook)}</p></div>`;
  const core=n===1?`${overview(n)}
    <div class="editorial"><h2>${esc(g.title)}</h2><p>${esc(g.risk)}</p><p>${esc(g.choice)}</p></div>
    <h2>从一次回答到下一次请求</h2>${loopMap()}
    ${g.extra[0].paragraphs.map(t=>'<p class="paragraph">'+esc(t)+'</p>').join('')}`:
    overview(n)+design(g);
  return intro+core+(plain?'':nextMode(n,'simulate',n===1?'用同一个问题试三种策略':'换个条件，看看路径如何改变'));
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
  return `<div class="editorial"><h2>${esc(g.deep.title)}</h2>
    ${g.deep.paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')}</div>
    ${n===1?`<h2>三种选择的适用条件</h2><ol class="reason">${g.extra[1].paragraphs[0].split('\n').map(t=>'<li>'+esc(t.slice(2))+'</li>').join('')}</ol>
    <p class="paragraph">比较 ${topicLink(14,'同一步失败后重试')}、${topicLink(4,'工具结果回写')} 和 ${topicLink(10,'下一步如何取得结果')}，可以看出重复请求的原因有何不同。</p>`:''}
    ${inset(n)}
    <section class="challenge"><h3>换个条件</h3><p>${esc(g.change.paragraphs[0])}</p><details><summary>查看推导</summary><p>${esc(g.change.paragraphs[1])}</p></details></section>
    <section class="quiz"><h2>检查理解</h2><p>${esc(c.q)}</p>${plain?`<details><summary>查看答案</summary>${esc(c.options[c.correct])}。${esc(c.why)}</details>`:
    c.options.map((op,i)=>`<button data-answer="${i}">${esc(op)}</button>`).join('')+'<p role="status"></p>'}</section>`;
}
