// The model below illustrates a normal step after preStep succeeds. It has no SDK or trace dependency.
export const lessons = {
  request: {
    title:"组装请求", fn:"buildRequest", chapter:2, box:[51,27], icon:"request",
    src:[0,709,725,710,710], also:[[717,721]], picks:[[717,721,"request"]],
    question:"下一次请求从哪里取消息？",
    note:"会话先生成当前可见的消息。构造请求时，消息和工具历史作为两个字段分别传入。",
    caveat:"写入会话只说明结果已记录。要证明实际请求带了它，还需核对出站内容。"
  },
  model: {
    title:"调用模型", fn:"stream", chapter:0, box:[270,27], icon:"model",
    src:[0,461,478,472,472], also:[[476,478]], picks:[[461,461,"request"]],
    question:"请求交给谁处理？",
    note:"优先使用已经准备好的调用。没有可用的返回流时，才从循环上下文取默认模型服务。",
    caveat:"这里负责接收流式片段。是否执行工具，要等回复组装好再判断。"
  },
  branch: {
    title:"响应分支", fn:"toolCalls.length", chapter:0, box:[270,155], icon:"branch",
    src:[0,566,580,568,569], picks:[[572,575,"tools"],[576,579,"settled"]],
    question:"说了“继续”，就会调用工具吗？",
    note:"先从回复里筛出工具调用块，再判断数量。文字表达的意愿不会触发工具。",
    caveat:"这里假设正常返回。若先命中第 566 行的长度上限，就不会进入这段判断。"
  },
  tools: {
    title:"分派工具", fn:"tools.execute", chapter:1, box:[270,284], icon:"tools",
    src:[0,568,580,572,575], picks:[[568,569,"branch"],[576,579,"settled"]],
    question:"谁把调用交给工具系统？",
    note:"循环把调用列表、本步可用的工具范围和并行上限交给工具服务，等待整个批次的结果。",
    caveat:"提交多个调用不保证同时运行。并行上限、工具策略和可用性都会影响执行。"
  },
  lookup: {
    title:"查找定义",fn:"source.get",chapter:1,box:[270,383],icon:"lookup",
    src:[3,188,204,197,199],
    question:"模型给出名字，程序怎样找到实现？",
    note:"工具系统用名称、当前智能体和本步的工具范围查找定义，同时检查拒绝条件。",
    caveat:"一个工具出现在注册表里，不代表当前智能体一定能调用它。"
  },
  invoke: {
    title:"执行工具",fn:"tool.execute",chapter:1,box:[270,478],icon:"invoke",
    src:[3,388,401,392,395],
    question:"哪一行真正执行工具？",
    note:"第 394 行调用已选定义的 execute。第一个参数是业务入参，第二个参数带有这次调用的执行环境。",
    caveat:"这里展示已通过前置检查的调用。错误与中止另有处理分支。"
  },
  result: {
    title:"写入会话",fn:"tool/result",chapter:1,box:[51,478],icon:"result",
    src:[2,252,266,256,258], also:[[264,264]],
    question:"返回值怎样找回原来的调用？",
    note:"写入结果消息时沿用调用编号，再用事件序号指向原调用。即使多个工具交错返回，也可以逐一对应。",
    caveat:"这段写入以启用日志为前提。错误也能写入会话，结果存在不等于工具成功。"
  },
  settled: {
    title:"批次返回",fn:"result.concluded",chapter:2,box:[51,284],icon:"settled",
    src:[0,568,580,579,579], also:[[576,578]], picks:[[568,569,"branch"],[572,575,"tools"]],
    question:"工具完成后还要问模型吗？",
    note:"工具批次先把额外上下文送进下一步的收件箱。只有批次要求结束时，这一步才返回完成信号。",
    caveat:"步骤的返回值会交给外层循环。即使收到了完成信号，外层仍要检查待处理输入。"
  },
  loop: {
    title:"循环判断",fn:"turnEnds",chapter:2,box:[51,155],icon:"loop",
    src:[0,374,384,382,383], also:[[378,381]],
    question:"步骤完成，整轮就结束了吗？",
    note:"先检查结束信号和收件箱。即将停止时还会通知插件，随后再次检查，以免遗漏刚加入的消息。",
    caveat:"继续表示回到下一步准备。准备阶段仍可能拒绝或提前退出，不保证一定会再次请求模型。"
  }
};

export const chapters = [["响应分支","branch"],["工具执行","tools"],["会话循环","loop"]];
export const initial = {call:true,concluded:false,pending:false,prepared:true,multiple:false};
export function pathFor({call,concluded,pending}){
  const end = !call || concluded;
  const stop = end && !pending;
  const path = ["request","model","branch"];
  if(call) path.push("tools","lookup","invoke","result","settled");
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
  if (id==="model") return null;
  const step=id==="request" && state.call ? 4 : 3;
  return {group:state.call?"search":"plain",step,k:id};
}
