const buildUrl=n=>n==='hooks'?'#read/s03/hooks':chapterUrl(n,'learn');
const buildIndex=n=>buildSteps.findIndex(([key])=>key===n);
const exampleURL='https://github.com/aihao16888/learn-deepseek-harness/blob/test/examples/version_agent.py';
function progression(n){
  const index=buildIndex(n),[,label,,gain]=buildSteps[index],next=buildSteps[index+1];
  return `<section class="extension"><small>文档版本 Agent　·　${index+1} / ${buildSteps.length}</small>
    <h3>${label}</h3><p>${gain}</p>
    ${next?`<a href="${buildUrl(next[0])}">${next[2]} <b>继续 · ${next[1]} →</b></a>`:`<a href="#route">回到完整调用，检查哪些能力实际参与了查询 →</a>`}</section>`;
}
function buildDiagram(stage,d){
  const x=[71,232,393,554], label=['模型',stage===2?'注册表检查':'执行前','读取文档','执行后'];
  const visited=[true,d.enabled&&stage>=2,d.read,stage>=3&&d.enabled];
  const active=visited.flatMap((v,i)=>v?[i]:[]);
  const end=x[active.at(-1)];
  const stop=d.guard?'amber':'teal';
  const path=active.slice(1).map((i,k)=>{
    const a=x[active[k]],b=x[i];
    return wire('build',b-a>170?`M${a} 48V17H${b}V48`:`M${a+64} 69H${b-65}`,'blue');
  }).join('');
  const caption=!d.enabled?'尚未接入查询工具':d.late?'数据已读取，结果被拦下':d.guard?'读取前拒绝，工具体没有执行':'工具结果进入下一次请求';
  return `<div class="buildGraph"><svg viewBox="0 0 625 172" role="img" aria-label="${caption}">${marker('build',['blue','teal','amber'])}
    ${!d.enabled?'<g><rect class="node" x="167" y="125" width="200" height="39" rx="8"/><text x="267" y="151">缺少版本依据</text></g>'+wire('build','M71 90V144H166','amber'):''}${path}${d.enabled?wire('build',`M${end} 91V141H71V92`,stop):''}
    ${label.map((v,i)=>`<g style="color:var(--${visited[i]?(i===1&&d.guard&&!d.late||i===3&&d.late?'amber':'blue'):'muted'})">
      <rect class="node" x="${x[i]-63}" y="49" width="126" height="41" rx="8" ${visited[i]?'':'stroke-dasharray="4 4"'}/>
      <text x="${x[i]}" y="75">${v}</text></g>`).join('')}
    <text x="312" y="126" fill="var(--${stop})">${caption}</text></svg></div>`;
}
function buildBoard(stage=0,doc='甲',policy='pre'){
  if(stage===4&&doc==='甲')policy='pre';
  const d=buildCase(stage,doc,policy),[n,label,why,gain,ref]=buildSteps[stage];
  const buddy=doc==='甲'?'乙':'甲',other=buildCase(stage,buddy,policy);
  const option=(key,value,name,chosen)=>`<button type="button" data-change="${key}" data-value="${value}" aria-pressed="${chosen}">${name}</button>`;
  return `<section class="buildBoard" data-stage="${stage}" data-doc="${doc}" data-policy="${policy}" aria-label="初次阅读">
    <div class="buildTabs">${buildSteps.slice(0,5).map(([,name],i)=>option('stage',i,(i+1)+' '+name,stage===i)).join('')}</div>
    <div class="buildInside">
      <h2>${why}</h2>
      <div class="buildChoices">${['甲','乙'].map(v=>option('doc',v,v+(v==='甲'?' · 可读':' · 受限'),doc===v)).join('')}
      ${stage>=3&&doc==='乙'?option('policy','pre','读取前拒绝',policy==='pre')+option('policy','post','读取后拦截',policy==='post'):''}</div>
      ${buildDiagram(stage,d)}
      <div class="buildFacts" role="status"><div><small>实际读取</small>${Number(d.read)} 次</div><div><small>返回给模型</small>${d.evidence}</div><div><small>观察记录</small>${d.audit}</div></div>
      ${stage===4?`<div class="pairProof"><b>再查${buddy}，让它先返回</b><p>返回顺序　B · ${buddy} → A · ${doc}</p><p>逐项提交　A · ${d.output}　/　B · ${other.output}</p></div>`:''}
      <p>${stage===0?'当前只能回答“没有版本依据”。接上查询工具，看看哪条线会连起来。':stage===1?(doc==='甲'?'甲查到了。切到受限的乙，如果只检查工具名会怎样？':'示例故意缺少鉴权，乙也被读出。加上权限检查前不能上线。'):d.late?'拦住答案也撤不回读取。把检查移到执行前，再看读取次数。':stage===4?'图和计数只展示第一项。上面两项按提交位置排序，用编号找回各自的文档。':gain}</p>
      <div class="buildLinks"><a href="${buildUrl(n)}">阅读${label}机制 →</a>${stage<4?option('stage',stage+1,'加上'+buildSteps[stage+1][1]+' →',false):'<a href="#route/pair/5">试两份一起查 →</a>'}</div>
      ${routeSource(d.late?'post':ref)}
    </div></section>`;
}
function buildRoad(){
  return `<section class="road">${buildGroups.map(([name,start,end],i)=>`<div class="g${i}"><h3><i></i> ${name}</h3>${buildSteps.slice(start,end).map(([n,label,why])=>`<a href="${buildUrl(n)}"><b>${label}</b><span>${why}</span></a>`).join('')}</div>`).join('')}</section>`;
}
function hooksLesson(){
  return `<div class="articleCopy"><h2>权限检查有了，为什么还要钩子？</h2>
    <p>文档服务已经能拒绝乙。现在团队想知道这一周有多少查询被拦下。只在读取函数里记日志，最需要记录的那批调用却根本进不了函数。</p>
    <p>钩子是框架留给扩展代码的执行位置。试着改变拦截时机，观察“实际读取”和“观察记录”。</p></div>
    ${buildBoard(3,'乙')}
    <div class="articleCopy"><h2>同一条指令，三个不同的时机</h2>
    <p><strong>执行前</strong>　先看 <code>tools/pre-execute</code>。策略可以放行、拒绝或要求确认。放行后还有守卫检查。示例中的乙在这里被拒绝。真正的业务服务仍要独立校验身份和文档权限。</p>
    ${routeSource('gate')}${routeSource('guardCheck')}
    <p><strong>执行后</strong>　把乙改成“读取后拦截”。这里假设演示数据源允许读取。<code>tools/post-execute</code> 能改掉交回的内容，却不能撤回刚才那次访问。</p>
    ${routeSource('post')}
    <p><strong>结果确定后</strong>　用 <code>tools/result</code> 观察最终结果。观察者失败时框架会记录警告，不能指望它否决已经完成的调用，也不能靠它保证审计记录一定落库。</p>
    ${routeSource('observer')}
    <h2>哪一种失败会跳过前后两个钩子？</h2>
    <p>回到上一节的注册表拒绝。它直接产生 <code>final-result</code>，跳过策略，结算时仍会通知结果观察者。预执行策略拒绝则产生 <code>post-result</code>，仍会进入执行后处理。两种情况都没有读取文档。</p>
    ${routeSource('reject')}${routeSource('complete')}${routeSource('finish')}
    <h2>用 Python 写应用时该接哪一层？</h2>
    <p>只要向用户显示进度，就把 <code>on_notification</code> 传给 <code>session.run</code>。它接收通知，不能代替运行时里的策略钩子。要在助手发起查询之前拒绝整个任务，可以先在应用入口鉴权。</p>
    ${routeSource('collect')}</div>${progression('hooks')}`;
}
function delivery(){
  return `<section class="delivery"><h2>同样是 completed，哪个版本能交付？</h2>
    <p>下面是独立示例的本地验证记录。使用 Python SDK 0.3.0rc2 和真实运行时，模型由脚本模拟。内置 read 只读取临时目录中的示例文件。</p>
    <div class="results"><table><thead><tr><th>条件</th><th>模型请求</th><th>读取</th><th>应用决定</th></tr></thead>
    <tbody><tr><td>模型没查</td><td>1</td><td>0</td><td>缺证据</td></tr>
    <tr><td>甲 · 正确回答</td><td>2</td><td>1</td><td>交付第 3 版</td></tr>
    <tr><td>乙 · 入口拒绝</td><td>0</td><td>0</td><td>未调用 SDK</td></tr>
    <tr><td>甲 · 故意答错</td><td>2</td><td>1</td><td>拦下错误答案</td></tr></tbody></table></div>
    <p>第二行和第四行的结束原因都是 completed。应用把调用编号、实际返回的版本与随机校验标记逐项核对，只有第二行能交付。乙在调用 SDK 之前就被拒绝，和运行时里拒绝单个工具的路径不同。</p>
    ${link(exampleURL,'查看 Python 示例')} </section>`;
}
