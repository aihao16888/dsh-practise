// The diagram is fixed. Its visits and comparisons come from the run, not the layout.
export const revision = "694d792285df923a7c11ae86cd107c66d8e082e8";
export const nodes = {
  request:[24,42,"请求组装","buildRequest",0,709,725,710,710,"会话历史变成下一次请求中的消息。"],
  model:[242,42,"调用模型","llm.stream",0,461,478,472,472,"这里只记录进入模型调用的位置，返回内容在响应分支核对。"],
  branch:[460,42,"响应分支","toolCalls.length",0,566,580,568,569,"只对结构化工具块计数。"],
  loop:[24,181,"循环判断","turnEnds / inbox",0,374,384,382,383,"有结束信号且没有待处理输入时退出本轮。"],
  settled:[242,181,"批次返回","result.concluded",0,572,580,579,579,"普通工具批次返回空的结束信号，循环仍要检查下一步。"],
  tools:[460,181,"工具分派","tools.execute",0,568,579,572,575,"一次模型回复可以提交多个工具调用。"],
  startup:[24,317,"注册插件","registry.register",1,24,34,27,29,"工具插件在当前环境注册工具，网页服务另行登记提供者。"],
  result:[242,317,"写入会话","tool/result",2,252,266,256,264,"写入返回事件后，还需核对后续请求是否实际携带了它。"],
  lookup:[460,317,"查找工具","source.get",3,188,204,197,199,"按工具名、当前智能体和本步的工具范围查找定义。"],
  http:[24,453,"网页接口","fetch(endpoint)",4,138,156,140,141,"接口状态反映本机转发器的响应，不代表已核实网页正文。"],
  provider:[242,453,"选择服务","resolveProvider",5,305,317,308,315,"按当前配置查找已登记且可用的网页服务提供者。"],
  invoke:[460,453,"执行工具","tool.execute",3,388,401,394,394,"从已选定的工具定义进入网页插件。"]
};
export const groups = [
  [12,10,632,258,"01    AGENT LOOP","#e9eef8"],
  [12,284,632,258,"02    WEB TOOLS","#e3f2ee"]
];
export const edges = [
  ["startup","request","M24 349 H10 Q5 349 5 344 V79 Q5 74 10 74 H24"],
  ["request","model","M194 74 H242"],
  ["model","branch","M412 74 H460"],
  ["branch","tools","M545 106 V181","有调用",545,144],
  ["branch","loop","M475 106 V135 Q475 144 466 144 H118 Q109 144 109 153 V181","无调用",299,144],
  ["tools","lookup","M545 245 V317"],
  ["lookup","invoke","M545 381 V453"],
  ["invoke","provider","M460 485 H412"],
  ["provider","http","M242 485 H194"],
  ["http","result","M109 453 V424 Q109 415 118 415 H318 Q327 415 327 406 V381","返回",217,415],
  ["result","settled","M327 317 V245"],
  ["settled","loop","M242 213 H194"],
  ["loop","request","M61 181 V106","继续",61,144]
];

const toolName = tool => ({web_search:"搜索岗位",web_fetch:"读取网页"})[tool] || "其他工具";
const idsOf = r => Array.isArray(r?.results) ? r.results : Object.keys(r?.results || {});
const idsLabel = (ids, byId) => ids.map(id => toolName(byId.get(id)?.tool));
const unknown = "未采集";
const good = c => ["已回填","错误已回填"].includes(c?.state);
const action = c => Array.isArray(c?.args?.queries) ? c.args.queries.join("、") : c?.args?.url || unknown;
const replyText = (t,step,reply) => step === 3 && t.words && reply.text ? t.words : reply.text ? "含文字" : "无文字块";

export function project(trace) {
  const rows = [], byId = new Map(trace.calls.map(c=>[c.id,c]));
  const internal = trace.internal || [];
  const visits = new Map(), attempts = new Map();
  function add(k,step,tag,input,output,raw,extra={}) {
    const slot = step + "/" + k;
    const visit = (visits.get(k) || 0) + 1, attempt = (attempts.get(slot) || 0) + 1;
    visits.set(k,visit); attempts.set(slot,attempt);
    rows.push({k,step,tag,input,output,attempt,visit,raw,origin:"内部采集",...extra});
  }
  function decision(e, origin) {
    const calls = e.ids.map(id=>byId.get(id));
    const stop = e.ids.length === 0;
    const info = {text:replyText(trace,e.step,e)};
    if (trace.detail && e.step===3) info["收到的详情"] = trace.calls[1]?.terms?.join("、") || unknown;
    const output = {"toolCalls.length":e.ids.length};
    if (origin==="内部采集") output["分支"]=stop?"返回完成信号":"分派工具";
    if (!stop) {
      output["工具"] = calls.map(c=>toolName(c?.tool)).join("、");
      output["参数"] = calls.map(action).join("、");
    }
    add("branch",e.step,stop?"文本":"调用",info,output,e,{
      origin, ids:e.ids, focus:stop?[569,569]:[568,569],
      desc:"SDK 只记录了回复结构。高亮是相关源码，内部判断未采集。",
      route:origin==="内部采集"?(stop?"loop":"tools"):undefined
    });
  }
  function append(c,raw,origin) {
    const result = c.error || c.state==="错误已回填" ? "工具报错" :
      c.sources ? c.sources.length+" 条链接" : c.characters ? c.characters+" 个字符" : "已返回";
    const req = trace.requests[c.request-1];
    const matched = good(c) && idsOf(req).includes(c.id);
    add("result",c.step,"回写",{"工具":toolName(c.tool),"参数":action(c)},
      {"结果":result,"招聘类型":c.terms?.join("、") || "—","首次携带":matched?"第 "+c.request+" 次请求":"未核实"},
      raw,{origin,call_id:c.id});
  }
  // SDK-only files have no evidence of registry lookups, provider selection or loop guards.
  if (!internal.length) {
    const steps = [...new Set([...(trace.steps||[]), ...trace.calls.map(c=>c.step)])].sort((a,b)=>a-b);
    for (const step of steps) {
      const reply = trace.replies?.find(r=>r.step===step);
      if (reply) decision(reply,"SDK 通知");
      for (const c of trace.calls.filter(c=>c.step===step)) {
        add("tools",step,"调用",{"工具":toolName(c.tool),"参数":action(c)},{"工具事件":"已记录"},c,
          {origin:"SDK 通知",call_id:c.id,desc:"记录到工具调用事件，内部注册表与实际分派未采集。"});
        if (c.result_seq!=null) append(c,c,"SDK 通知");
      }
    }
    return rows;
  }
  const registrations = internal.filter(e=>["register","registerFetch","registerSearch"].includes(e.kind));
  if (registrations.length) add("startup",0,"注册",{},
    {"工具":registrations.filter(e=>e.tool).map(e=>toolName(e.tool)), "服务":registrations.filter(e=>e.provider).map(e=>e.provider)},registrations);
  let lastResults=[];
  for (const e of internal) {
    const c = byId.get(e.id), step=e.step ?? c?.step, ref={call_id:e.id};
    const input = c ? {"工具":toolName(c.tool),"参数":action(c)} : {};
    switch(e.kind) {
      case "assemble":
        add("request",step,"组装",{"步骤":step},{"messages":e.messages,"工具结果数":e.results.length,
          "新增":idsLabel(e.results.filter(id=>!lastResults.includes(id)),byId).join("、")||"无",
          "沿用":e.results.filter(id=>lastResults.includes(id)).length,
          "移除":lastResults.filter(id=>!e.results.includes(id)).length},e,{ids:e.results});
        lastResults=e.results;
        break;
      case "model":
        add("model",step,"模型",{"步骤":step},{"调用位置":"stream"},e); break;
      case "decision": decision(e,"内部采集"); break;
      case "dispatch": add("tools",step,"分派",{"调用数":e.count},{"进入":"tools.execute"},e); break;
      case "lookup": add("lookup",step,"查找",input,{"可见":e.found},e,ref); break;
      case "invoke": add("invoke",step,"执行",input,{"调用":"tool.execute"},e,ref); break;
      case "search": case "fetch":
        add("invoke",step,e.kind==="search"?"搜索":"详情",input,{"调用":e.kind==="search"?"runSearchQueries":"ctx.web.fetch"},e,
          {...ref,location:e.kind==="search"?[6,399,409,402,405]:[7,497,510,500,504],
            method:e.kind==="search"?"web_search":"web_fetch"}); break;
      case "provider": add("provider",step,"服务",input,{"选中服务":e.provider},e,ref); break;
      case "http": add("http",step,"发出",{"方法":"POST","路径":e.path},{"阶段":"开始请求"},e,ref); break;
      case "response": add("http",step,"响应",input,{"HTTP 状态":e.status},e,{...ref,focus:[140,152]}); break;
      case "append": if(c)append(c,e,"内部采集 + 请求核对"); break;
      case "settled": add("settled",step,"结算",{"concluded":e.concluded},{"本步返回":e.concluded?"completed":"null"},e); break;
      case "loop": {
        const end=!!e.end && e.pending===0;
        add("loop",step,end?"结束":"继续",{"结束信号":e.end??"无","待处理输入":e.pending},
          {"下一步":end?"结束本轮":"继续准备"},e,{focus:end?[382,382]:[382,383],route:end?"exit":"request"});
      }
    }
  }
  return rows;
}

export function firstDifference(left,right) {
  // Compare aligned observable fields only. Generated call IDs, event clocks and sequence offsets are excluded.
  const key=e=>[e.step,e.k,e.attempt].join("/");
  const other=new Map(right.map(e=>[key(e),e]));
  const i=left.findIndex(e=>{
    const peer=other.get(key(e));
    return !peer || JSON.stringify([e.input,e.output])!==JSON.stringify([peer.input,peer.output]);
  });
  return i;
}
