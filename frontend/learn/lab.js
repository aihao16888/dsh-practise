// The same deterministic teaching model runs here and in the repository tests.
const lab={situation:2,policy:2,limit:2,known:0};
function labView(plain=false){
  const {situation,policy,limit}=lab;
  const pick=(key,index,label,selected)=>`<button data-lab="${key}" data-value="${index}" aria-pressed="${index===selected}">${label}</button>`;
  const runs=loopLab.strategies.map((_,j)=>loopLab.run(situation,j,limit,lab.known));
  const rows=runs.map(({events,done},j)=>{
    const end=events.at(-1),label=loopLab.strategies[j];
    return `<tr class="${policy===j?'viewing':''}"><th>${plain?label:pick('policy',j,label,policy)}</th><td>${end.requests}</td><td>${end.reads}</td><td class="${done?'resolved':'blocked'}">${done?end.text:'证据不足'}</td></tr>`;
  }).join('');
  return `<section class="lab"><h2>同一个问题，三种做法</h2>
    <p>当前超时是多少秒？先让固定流程只查应用配置，再给它补一条已知规则。模型由一段确定性规则代替，不联网。改变材料，比较哪种做法能得出答案。</p>
    ${plain?'<p>示例为间接引用，最多读取两次。</p>':`<div class="labControls"><div class="switch">${loopLab.situations.map(({label},i)=>pick('situation',i,label,situation)).join('')}</div>
      <div class="switch">${[1,2,3].map(j=>pick('limit',j,'最多读 '+j+' 次',limit)).join('')}</div></div>
    <div class="extraRule"><button data-lab="known" data-value="${1-lab.known}" aria-pressed="${!!lab.known}"><span>${lab.known?'✓':'＋'}</span> 固定流程也查网关</button><small>当配置指向网关时，再读一次网关说明</small></div>`}
    <div class="results" aria-live="polite">
      <table><thead><tr><th>做法</th><th>模型请求</th><th>工具读取</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="events"><h3>${loopLab.strategies[policy]} · ${loopLab.situations[situation].label}</h3>
      <ol>${runs[policy].events.map(e=>`<li><b>${e.role}</b><span>${e.text}</span></li>`).join('')}</ol></div>
    </div>
    <p class="hint">${plain?'':'点击表中做法切换记录。'}次数只代表这个教学模型。间接引用可以靠增加规则解决。读取上限仅对循环生效。</p>
  </section>`;
}
function changeLab(b){
  const key=b.dataset.lab;
  lab[key]=Number(b.dataset.value);
  b.closest('.lab').outerHTML=labView();
  document.querySelector('[data-lab="'+key+'"]'+(key==='known'?'':'[aria-pressed=true]')).focus({preventScroll:true});
}
