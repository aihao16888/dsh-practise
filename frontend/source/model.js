// The model below illustrates a normal step after preStep succeeds. It has no SDK or trace dependency.
export const lessons = {
  request: {
    title:"组装请求", fn:"buildRequest", box:[51,27], icon:"request",
    src:[0,709,725,710,710], also:[[717,721]], picks:[],
    question:"日志有 5 条，为什么只取出 3 条消息？",
    note:"buildRequest 组装请求时，会用 deriveMessages() 从会话日志里整理出对话。下面点一行，看看它为什么进入消息列表，或者只留在日志里。",
    caveat:"写入会话只说明结果已记录。要证明实际请求带了它，还需核对出站内容。"
  },
  model: {
    title:"调用模型", fn:"stream", box:[270,27], icon:"model",
    src:[0,461,478,472,472], also:[[476,478]], picks:[[461,461,"request"]],
    question:"请求交给谁处理？",
    note:"上一站只装好了请求。这里才向模型取回复。模型可能分多次返回内容，循环把这些片段攒起来，稍后再拼成一条完整回复。",
    caveat:"这里负责接收流式片段。是否执行工具，要等回复组装好再判断。"
  },
  branch: {
    title:"响应分支", fn:"toolCalls.length", box:[270,155], icon:"branch",
    src:[0,566,580,568,569], picks:[[572,575,"tools"],[576,579,"settled"]],
    question:"说了“继续”，就会调用工具吗？",
    note:"同一句“我会继续”，可以只是一段文字，也可以附带一条机器能执行的指令。代码只数类型为 tool-call 的内容块，数量为零就提前返回。",
    caveat:"这里假设正常返回。若先命中第 566 行的长度上限，就不会进入这段判断。"
  },
  tools: {
    title:"分派工具", fn:"tools.execute", box:[270,284], icon:"tools",
    src:[0,568,580,572,575], picks:[[568,569,"branch"],[576,579,"settled"]],
    question:"谁把调用交给工具系统？",
    note:"一次回复可以同时要求查两家公司。循环把所有指令一起交给工具服务，再等整批结果。具体先跑谁、能否同时跑，由工具服务安排。",
    caveat:"提交多个调用不保证同时运行。并行上限、工具策略和可用性都会影响执行。"
  },
  lookup: {
    title:"查找定义",fn:"source.get",box:[270,383],icon:"lookup",
    src:[3,188,204,197,199],
    question:"模型给出名字，程序怎样找到实现？",
    note:"模型只给了名字。框架会结合当前智能体和这一步可用的工具，找到保存着执行函数的定义。即使找到了，明确拒绝也能拦下这次调用。",
    caveat:"一个工具出现在注册表里，不代表当前智能体一定能调用它。"
  },
  invoke: {
    title:"执行工具",fn:"tool.execute",box:[270,478],icon:"invoke",
    src:[3,388,401,392,395],
    question:"哪一行真正执行工具？",
    note:"找到工具和真正运行它是两件事。第 394 行把“要查什么”和“这次调用由谁发起、何时取消”分别传入函数，等它返回。",
    caveat:"这里展示已通过前置检查的调用。错误与中止另有处理分支。"
  },
  result: {
    title:"写入会话",fn:"tool/result",box:[51,478],icon:"result",
    src:[2,252,266,256,258], also:[[264,264]],
    question:"返回值怎样找回原来的调用？",
    note:"如果同时搜索两家公司，先完成的可能是第二家。框架按原调用顺序提交结果，用调用编号配对消息，还用事件序号指回启动记录。",
    caveat:"这段写入以启用日志为前提。错误也能写入会话，结果存在不等于工具成功。"
  },
  settled: {
    title:"批次返回",fn:"result.concluded",box:[51,284],icon:"settled",
    src:[0,568,580,579,579], also:[[576,578]], picks:[[568,569,"branch"],[572,575,"tools"]],
    question:"工具完成后还要问模型吗？",
    note:"查到链接通常还要读详情。普通批次返回 null，意思是这一步没提出结束。若工具明确要求结束，才返回 completed，外层还要再判断。",
    caveat:"步骤的返回值会交给外层循环。即使收到了完成信号，外层仍要检查待处理输入。"
  },
  loop: {
    title:"循环判断",fn:"turnEnds",box:[51,155],icon:"loop",
    src:[0,374,384,382,383], also:[[378,381]],
    question:"步骤完成，整轮就结束了吗？",
    note:"一次任务可以多次问模型。即使这一步说“完成”，只要还有新消息就不能在这里退出。框架通知插件后会再检查一次，避免漏掉刚到的输入。",
    caveat:"继续表示回到下一步准备。准备阶段仍可能拒绝或提前退出，不保证一定会再次请求模型。"
  }
};

// One owner per node. Crossing a chapter is allowed without changing the simulated path.
export const chapters = [
  ["请求组装", "request"],
  ["模型调用与响应", "model","branch"],
  ["工具执行", "tools","lookup","invoke","result"],
  ["循环控制", "loop","settled"]
];
export const chapterOf = id => chapters.findIndex(([, ...keys])=>keys.includes(id));
export const initial = {call:true,concluded:false,pending:false,prepared:true,multiple:false,refused:false,history:1};
export function pathFor({call,concluded,pending,refused}){
  const end = !call || (!refused && concluded);
  const stop = end && !pending;
  const path = ["request","model","branch"];
  if(call) {
    path.push("tools","lookup");
    if(!refused)path.push("invoke");
    path.push("result","settled");
  }
  path.push("loop",stop?"exit":"request");
  return {path,end,stop};
}
export function nextNode(id,state){
  const {path}=pathFor(state);
  const i=path.indexOf(id);
  return i<0?null:path[i+1];
}
// Matching is explicit. A source-only scenario may have no recorded counterpart.
export function replayPoint(id, state) {
  const {path}=pathFor(state);
  if (!path.includes(id) || state.pending || (state.call && (state.concluded || state.multiple))) return null;
  if (id==="model" || (id==="request" && state.history!==1) || (state.call && state.refused)) return null;
  const step=id==="request" && state.call ? 4 : 3;
  return {group:state.call?"search":"plain",step,k:id};
}
