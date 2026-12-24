// Deterministic teaching data. An execution is derived from one case, never live traffic.
const trailCases={
 lookup:{label:'查一份文档',question:'甲文档的已发布版本是什么？',ids:['甲']},
 pair:{label:'乙先完成',question:'甲、乙两份文档的已发布版本分别是什么？',ids:['甲','乙']},
 denied:{label:'读取被拒',question:'甲文档的已发布版本是什么？',ids:['甲'],deny:true},
 given:{label:'已有答案',question:'已知甲文档发布的是第 3 版，请复述版本。',ids:[]}
};
const trailDecisions=[
 ['先选最短的路径','如果只查固定字段，直接调用业务接口即可。需要理解含糊的要求、从多份证据选择下一步时，再考虑循环。把清晰的限制留在程序里。',[1,6]],
 ['把能力交给框架','只暴露必要的只读操作。应用提供受控的业务接口和身份上下文，可通过已注册工具或 MCP 连接。先检查工具是否真的出现在当前会话中。',[17,18,2]],
 ['在服务端判定权限','模型可以提出文档编号，业务服务依据调用者身份检查可读范围。只返回必要字段。查不到与无权访问分别处理，失败时不补猜版本。',[3,4]],
 ['让失败可追踪','使用通知显示进度，保存必要的调用关联与结束原因。重试前确认上次操作是否已产生影响。后续若引入写操作，还要单独设计确认与防重。',[9,14,15]]
];
function walkthrough(name){
 const {question,ids,deny}=trailCases[name];
 const frames=[],requestsData=[],history=[['用户',question]];
 const calls=ids.map((doc,i)=>({doc,id:i?'B':'A',value:deny?'拒绝读取':i?'第 7 版':'第 3 版'}));
 let reads=0;
 function add(key,chapter,from,to,action,title,why,data,owner,...refs){
   frames.push({key,chapter,from,to,action,title,why,data,owner,refs,reads,
     requests:requestsData.length,requestsData:requestsData.slice()});
 }
 add('sdk',20,0,1,'提交问题','为什么先订阅通知？',
   '如果先发问题，再开始接收通知，就可能错过消息入队的通知。SDK 先订阅会话通知，再提交问题。',
   [['应用调用','session.run("'+question+'")'],['发送','session/query · 普通文本']],
   '让同一件工作使用对应的会话。通知可用于显示进度。','run','subscribe','query','handle');
 add('inbox',20,1,4,'入队','拿到回执，还没有答案',
   '这句输入没有斜杠，直接走普通提示路径。followup 把用户消息交给下一轮并要求唤醒。返回的编号用来匹配哪条消息进了收件箱。',
   [['消息编号','M · 本例简写'],['已知','问题已提交'],['未知','工具是否执行、最终版本']],
   '别把消息编号当作查询结果。命令输入有独立的完成逻辑。','guard','prompt','receipt','inbox','received','match');
 requestsData.push(history.slice());
 add('first',1,1,2,'首次请求','框架发起第一次模型请求',
   '假设会话空闲且步骤获准。驱动开始这一轮，写入用户问题，取当前可见消息，再把请求交给模型。工具定义说明有哪些能力，不含文档的查询结果。',
   [['用户消息',question],['可选工具','published_version · 示例只读工具']],
   '明确传入的是已知事实还是待查对象。缺少真实来源时，不应让模型凭记忆猜版本。','wake','enter','append','request','stream');
 if(calls.length){
   const ask=calls.map(c=>c.id+' · published_version('+c.doc+')').join('，');
   history.push(['助手',ask]);
   add('calls',2,2,1,'请求工具','模型给出指令，数据还没回来',
    '框架保存助手消息，从内容里挑出工具指令，交给批量入口 tools.execute。A 和 B 这样的编号只标识调用，不能用来证明对方有权限。',
    [['拟调用',ask],['业务返回','尚无']],
    '用服务端可信身份核对访问范围，限制模型可以指定的参数。','ask','start');
   if(!deny)reads+=calls.length;
   add('dispatch',2,1,deny?1:3,deny?'提前拒绝':'读取版本',deny?'没有业务读取，仍有错误结果':'找到定义，调用具体实现',
    deny?'本例假定工具注册表在准备阶段明确拒绝，调用未取消。管线提前返回错误，不进入工具体。拒绝本身就是接下来需要处理的信息。':
    '按名查找工具，假设检查通过，随后进入 tool.execute。这里假设工具已经注册，在接入方的服务中读版本。'+(calls.length>1?'两项都允许并发，且容量至少为二。':''),
    [['收到指令',calls.length+' 条'],['工具体执行',reads+' 次']],
    deny?'说明无法取得证据，不要扩大权限自动重试。':'校验文档标识，返回已发布版本，避免把草稿混进结果。','lookup',...(deny?['reject','complete','finish','observer']:['gate','guardCheck','invoke','post','finish','observer']));
   const slots=[],results=[];
   let cursor=0;
   for(const c of [...calls].reverse()){
     slots[calls.indexOf(c)]=c;
     while(slots[cursor])results.push(slots[cursor++]);
     if(cursor===0)add('pending',4,3,1,'乙先完成','第二格有值，第一格还空着',
      '乙的读取先完成。框架按原序存放结果。提交游标正在等甲，不能跳过空格。此刻还没有本批的工具结果写进会话。',
      [['第一格 · A','等待甲'],['第二格 · B','乙 · '+c.value],['已提交',cursor+' 项']],
      '区分工具返回和结果提交。不能根据第一个完成时间给用户标注甲的版本。','prepare','order');
   }
   const rows=results.map(c=>[c.id+' · '+c.doc,c.value]);
   add('ordered',4,deny?1:3,1,deny?'提交错误':'按序提交','谁的结果，排在第几项？',
    (deny?'准备阶段产生的错误也占一个位置。':'每一项都有自己的位置。')+'提交从前向后进行。每次写入会话都会经历下一步的检查与通知。多项时，图中把逐项发生的动作按职责合并展示。',
    rows,'用调用编号配对。同名工具执行两次时，单看工具名无法区分对应的文档。',deny?'reject':'prepare','order','commit');
   add('record',9,1,4,'追加结果','把结果写成会话事件',
    '本例开启批次日志。工具结果事件带有调用编号。会话校验后先收集监听者，再追加内存日志和数据，随后通知观察者。历史里还有很多运行事件，不会全部送给模型。',
    rows.map(([key,val])=>['tool/result',key+' · '+val]),'区分事件和业务事实。事件通知到达也不能独自证明长期保存已经完成。','commit','notify');
   history.push(...results.map(c=>['工具 '+c.id,c.doc+' · '+c.value]));
   add('derive',10,4,1,'派生消息','下一步从哪里拿到新证据？',
    '假设批次未要求收尾、下一步获准。框架再次构造请求。deriveMessages 从当前可见的位置取出消息，跳过不产生消息的记录。这里保留原问题、助手指令和相应工具结果。',
    history.slice(),'把工具返回控制在最小必要范围。可见消息与内部事件日志有不同的用途。','continue','surface','derive','request');
   requestsData.push(history.slice());
   add('second',1,1,2,'再次请求','第二次请求只多了什么？',
    '此时没有新的用户输入。框架把整理好的消息交给模型。这一步增加了助手指令和工具结果。就算收到的是错误，也能据此说明缺少证据。与网络失败重试不同，这里已经进入新步骤。',
    history.slice(1),'比较两份请求的内容，再判断额外调用是否有价值。若只需结构化字段，可考虑直接展示。','request','stream');
 }
 const answer=deny?'没有读取权限，无法确认甲的已发布版本。':calls.length?calls.map(c=>c.doc+'为'+c.value).join('，')+'。':'甲为第 3 版。';
 add('text',1,2,1,'文本答复','模型这次没有提出工具指令',
   (calls.length?'模型依据新收到的结果给出示例答复。':'输入本身已提供版本，模型这次直接复述。')+'没有新工具指令时单步报告完成。假设停止通知前后都没有新输入，框架记录本轮结束，驱动随后回到空闲。',
   [['答复',answer],['队列','无待处理消息']],
   '判断内容是否有证据支撑。完成一轮只代表本次处理收尾。','ask','stop','end','idle');
 add('return',20,1,0,'交回结果','一次 run 在这里交回结果',
   '从订阅开始，SDK 先匹配刚才的消息入队记录，持续收集事件。普通输入等到同一会话空闲后才返回 RunResult。SDK 从后往前找最后一条助手消息，拼接其中的文本块。它另外查找最后一次轮次结束事件，取出结束原因。这里假定没有重叠活动。',
   [['final_response',answer],['finish_reason','completed'],['业务问题',deny?'未解决 · 读取被拒':calls.length?'取得证据':'已复述输入，未独立核实']],
   '分别判断运行状态与业务目标。切换到“读取被拒”，观察正常结束时为何仍不能交付版本号。','collect','wait','result','response','reason');
 return frames;
}
