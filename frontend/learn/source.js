function code(p,idx){
  return `<figure data-part="${idx}"><figcaption>${link(root+'blob/'+sha+'/'+p.path+'#L'+p.start+'-L'+p.end,p.path+'　L'+p.start+'–'+p.end)}</figcaption><div class="listing">${p.code.map((s,i)=>`<div class="line ${i+p.start===p.focus?'hit':''}" data-line="${i+p.start}"><b>${i+p.start}</b><code>${highlight(s)}</code></div>`).join('')}</div></figure>`;
}
function design(g){
  return `<section class="design"><h2>${esc(g.title)}</h2>
    <div class="choices"><div><h3>直接做会怎样</h3><p>${esc(g.risk)}</p></div>
    <div><h3>框架的做法与取舍</h3><p>${esc(g.choice)}</p></div></div></section>`;
}
// Keep the source intact. Explanations reference line numbers in the pinned excerpt.
function annotatedPart(p,j){
  const entries=Object.entries(p.notes);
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
