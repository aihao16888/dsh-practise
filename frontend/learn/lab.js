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
    <p>甲文档发布到了第几版？先让固定流程只查甲文档，再给它补一条已知规则。模型由一段确定性规则代替，不联网。改变材料，比较哪种做法能得出答案。</p>
    ${plain?'<p>示例为间接引用，最多读取两次。</p>':`<div class="labControls"><div class="switch">${loopLab.situations.map(({label},i)=>pick('situation',i,label,situation)).join('')}</div>
      <div class="switch">${[1,2,3].map(j=>pick('limit',j,'最多读 '+j+' 次',limit)).join('')}</div></div>
    <div class="extraRule"><button data-lab="known" data-value="${1-lab.known}" aria-pressed="${!!lab.known}"><span>${lab.known?'✓':'＋'}</span> 固定流程也查主文档</button><small>当甲文档指向主文档时，再读一次主文档</small></div>`}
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

// The learner controls the handoff. Omitting the result is a counterexample.
function handoff(stage='ask'){
  const frames=walkthrough('lookup');
  const at=k=>frames.find(f=>f.key===k);
  const done=stage==='sent', read=stage!=='ask';
  const messages=done?at('second').requestsData[1]:at('first').requestsData[0];
  const button=(value,label)=>`<button type="button" data-handoff="${value}">${label}</button>`;
  return `<section class="handoff" aria-label="尝试传递查询结果">
    <div class="handoffTop"><b>${done?'第二次请求':'第一次请求'}</b><small>离线推演</small></div>
    <div class="exchange">
      <div><strong>模型收到的消息</strong>${messages.map(([who,msg])=>`<p><small>${who}</small>${esc(msg.replace('A · published_version(甲)','查询甲文档的版本'))}</p>`).join('')}</div>
      <div><strong>文档系统</strong><p>${read?at('ordered').data[0][1]:'尚未查询'}</p></div>
    </div>
    <div role="status">${done?'模型有了依据，答复“甲文档已发布到第 3 版”。':stage==='direct'?'页面直接显示“第 3 版”。只需要这个字段，就可以省去第二次请求。':stage==='skip'?'用户还没收到版本号。框架已经拿到结果，但没有交给模型，也没有展示给用户。':read?'你拿到了第 3 版。要怎么答复用户？':'模型请求查询甲文档。试着替框架执行这一步。'}</div>
    <div class="actions">${!read?button('read','执行查询 →'):done||stage==='direct'?button('ask','从头再试'):button('sent','把结果发给模型 →')+button('direct','直接显示版本号')+(stage==='read'?button('skip','到此结束'):'')}</div>
  </section>`;
}
