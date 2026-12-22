import { $, node, disclosure, linkTo, message } from "./ui.js";

const base = "https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/";
const agent = "core/agent-loop/src/agent.ts";
const pipeline = "core/tools/src/pipeline.ts";
const sources = {
  register: ["web/tool-web/src/readiness.ts", "26-31", "ctx.tools.include(registry)"],
  providers: ["web/web-deepseek-api/src/index.ts", "178-192", "ctx.web.registerSearchProvider(…)"],
  assemble: [agent, "710-725", "const boundaryMessages = session.deriveMessages()"],
  model: [agent, "461-472", "preparedCall?.stream(request) ?? this.loopCtx.llm.stream(request)"],
  decision: [agent, "568-575", "const toolCalls = message.content.filter(block => block.type === 'tool-call')"],
  stop: [agent, "568-569", "if (toolCalls.length === 0) return { kind: 'completed' }"],
  dispatch: [agent, "572-579", "await this.loopCtx.tools.execute(…)"],
  lookup: [pipeline, "192-204", "this.source.get(name, agent, exec.toolStep)"],
  invoke: [pipeline, "390-399", "await tool.execute(exec.arguments, exec)"],
  search: ["web/tool-web/src/search.ts", "271-280", "ctx.web.search(…)"],
  fetch: ["web/tool-web/src/fetch.ts", "497-508", "ctx.web.fetch(…)"],
  provider: ["web/web/src/index.ts", "306-317", "const provider = providers.get(configuredId)"],
  http: ["web/web-deepseek-api/src/transport.ts", "135-156", "response = await fetch(endpoint, …)"],
  append: ["core/tools/src/batch.ts", "252-266", "agent!.session.append('tool/result', …)"],
  settled: [agent, "576-579", "return result.concluded ? { kind: 'completed' } : null"],
  loop: [agent, "375-384", "if (turnEnds && this.inbox.nextStep.length === 0) break"]
};

function sourceRef(key) {
  const [file, lines, code] = sources[key];
  const box = node("div", null, "srcLine");
  box.append(linkTo(file.split("/").at(-1) + " · 第 " + lines.replace("-", "–") + " 行",
    base + file + "#L" + lines.replace("-", "-L")), node("code", code));
  return box;
}

export function workspace(jobs) {
  $("workspace").hidden = !jobs;
  $("lesson").hidden = jobs;
  $("learn").setAttribute("aria-pressed", String(!jobs));
  $("jobs").setAttribute("aria-pressed", String(jobs));
}

export function initLesson() {
  $("learn").onclick = () => workspace(false);
  $("jobs").onclick = () => workspace(true);
  let pair;
  const variants = [["plain", "plain"], ["withCall", "search"]];
  function switchCase(key) {
    for (const [id, which] of variants) $(id).setAttribute("aria-pressed", String(key === which));
    drawTrace($("sample"), pair[key], {initial:3, lesson:true});
  }
  async function load(run) {
    $("rerun").disabled = true;
    $("labStatus").textContent = run ? "正在本机依次执行两组 SDK 会话，当前仍可查看已有记录…" : "正在读取离线样本…";
    try {
      const response = await fetch("/experiment", run ? {
        method:"POST", headers:{"Content-Type":"application/json", "X-Jobs":"1"}, body:"{}"
      } : {});
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "无法读取本机实验。");
      pair = data;
      for (const [id, which] of variants) {
        const t = pair[which];
        $(id).querySelector("span").textContent = t.requests.length + " 次请求 · " +
          (t.report ? "入选 " + t.report.included.length + " 个岗位" : "没有合格报告");
        $(id).onclick = () => switchCase(which);
      }
      $("pair").hidden = false;
      $("labStatus").textContent = (run ? "本机本次运行" : "内置实测回放") + "　·　" +
        (data.search.internal.length ? "已采集函数执行记录" : "仅 SDK 和请求记录") + "　·　两组校招详情已核对一致";
      switchCase("search");
    } catch (err) {
      $("labStatus").textContent = (err instanceof TypeError ? "无法连接实验服务。" : err.message) +
        (pair ? " 页面保留上次结果。" : "");
    } finally {
      $("rerun").disabled = false;
    }
  }
  $("rerun").onclick = () => load(true);
  load(false);
}

const isSearch = c => c?.tool === "web_search";
const errorOf = c => c?.error || c?.state === "错误已回填";
const pressed = (el, active) => el.setAttribute("aria-pressed", String(active));
function title(batch, reply, trace, step) {
  if (!batch.length) return trace.finish === "completed" && step === trace.steps?.at(-1) ?
    (trace.report ? "交付报告" : "本轮结束") : (reply?.text ? "文字回复" : "未见调用");
  if (batch.length > 1) return batch.length + " 次调用";
  const c = batch[0];
  if (errorOf(c)) return isSearch(c) ? "搜索失败" : "读取失败";
  if (isSearch(c)) return trace.calls.some(x => isSearch(x) && x.step < step) ? "再次搜索" : "搜索岗位";
  const type = c.terms?.join("") || "";
  if (type.includes("校园招聘") || type.includes("校招")) return "读到校招";
  if (type.includes("社会招聘") || type.includes("社招")) return "读到社招";
  return "读取详情";
}

// Project one selected call. Never attribute an adjacent call's provider or HTTP response to it.
export function explain(trace, step, c, options = {}) {
  const events = trace.internal || [];
  const at = kind => events.find(e => e.step === step && e.kind === kind);
  const byCall = kind => c && events.find(e => e.id === c.id && e.kind === kind);
  const batch = trace.calls.filter(x => x.step === step);
  const start = at("assemble"), reply = at("decision"), sdk = trace.replies?.find(r => r.step === step);
  const count = (reply || sdk)?.ids?.length;
  const loop = at("loop"), settled = at("settled");
  const lookup = byCall("lookup"), invoke = byCall("invoke");
  const handler = byCall(isSearch(c) ? "search" : "fetch"), provider = byCall("provider");
  const sent = byCall("http"), response = byCall("response"), write = byCall("append");
  const next = trace.steps?.find(n => n > step);
  const last = step === trace.steps?.at(-1);
  const linked = c && c.request && ["已回填", "错误已回填"].includes(c.state);
  const nextRequest = linked && trace.requests[c.request - 1];
  const projected = c && events.find(e => e.kind === "assemble" && e.step > step && e.results.includes(c.id));
  const destination = c && (isSearch(c) ? c.args.queries?.join("、") : c.args.url);
  const words = options.lesson && step === 3 && sdk?.text ? "“" + trace.words + "”" : null;
  const missing = "本次没有这处内部记录。";
  const route = [];
  function stage(key, name, value, question, fact, why, refs, rows, sdkLabel) {
    route.push({key, name, value, question, fact, why, refs, rows:rows.filter(Boolean), sdkLabel});
  }
  const registry = events.filter(e => ["register","registerSearch","registerFetch"].includes(e.kind));
  const tools = registry.filter(e => e.kind === "register").length;
  const offered = trace.requests[0]?.tools || [];
  stage("setup", "插件注册", tools ? tools + " 个网页工具" : "查看可用工具", "工具是从哪里来的？",
    tools ? "运行时把 " + tools + " 个工具放进注册表，另外登记了 " + (registry.length - tools) + " 个服务提供者。" :
      (offered.length ? "首次请求列出 " + offered.length + " 个工具。未采集注册过程。" : missing),
    "工具插件定义模型能调用什么。网页服务保存具体实现。两者通过同一个运行环境提供的服务连接。",
    ["register","providers"], registry, offered.length && "请求记录");
  stage("input","组装上下文", start ? start.messages + " 条消息" : "查看请求",
    "模型这一轮拿到了什么？", start ? "从会话生成 " + start.messages + " 条消息，其中有 " +
      start.results.length + " 条工具返回。" + (options.lesson && step === 3 ? "最新详情是“校园招聘，深圳，3 年以上经验”。" : "") : missing,
    "运行时从会话历史还原模型消息，再把工具清单和模型配置一起交给模型服务。消息条数与请求次数是两个概念。",
    ["assemble","model"], [start, at("model")]);
  stage("reply","模型回复", words ? "“我会继续搜索”" : (sdk || reply) ? ((sdk || reply).text ? "含文字" : "无文字块") : "未采集回复",
    "模型说了什么，又要求做什么？",
    (words ? "两组文字相同，都是" + words + "。" : "") +
    (count != null ? "这条回复包含 " + count + " 个工具调用。" : "旧记录没有保存回复结构。") +
    (destination ? " 所选目标为 " + destination : ""),
    "SDK 的会话通知可以区分普通文字和结构化操作。模型表达的意图与工具真正运行是两个不同的观察点。",
    ["decision"], [], sdk && "SDK 通知");
  stage("decision","提取工具调用", count == null ? (batch.length ? "已见 " + batch.length + " 次执行" : "未采集") : count + " 个调用",
    count === 0 ? "为什么它停下来了？" : "什么触发了工具执行？",
    count == null ? "只能核对工具事件，无法还原完整回复。" : count === 0 ?
      "回复里没有工具调用块。" + (loop?.end === "completed" ? "本步给出了完成信号。" : "") :
      "回复中有 " + count + " 个工具调用块。" + (at("dispatch") ? "运行时将它们交给工具执行器。" : "") +
      (destination ? " 本次选择了" + (isSearch(c) ? "搜索“" + destination + "”。" : "读取 " + destination) : ""),
    "运行时按内容块的类型筛选。即使一句话中写着“继续搜索”，文字本身也不会调用搜索工具。",
    count === 0 ? ["stop","loop"] : ["decision","dispatch"], [reply,at("dispatch")], sdk && "SDK 通知");
  if (c) {
    stage("lookup","查找工具", invoke ? (isSearch(c) ? "搜索岗位" : "读取网页") : lookup?.found ? "找到定义" : "未确认",
      "工具名称如何变成函数？", (lookup ? (lookup.found ? "在当前智能体的工具范围内找到了定义。" : "没有找到可见的工具定义。") : missing) +
        (invoke ? "执行器调用了" + (isSearch(c) ? "搜索" : "读取") + "函数。" : ""),
      "注册表按工具名、当前智能体和本步工具清单查找实现。参数校验、权限与调度发生在实际调用之前。",
      ["lookup","invoke"],[lookup,invoke]);
    stage("provider","选择服务", provider ? (isSearch(c) ? "DeepSeek 搜索" : "DeepSeek 读取") : "未确认",
      "网页请求由谁接手？", (handler ? "工具已解析" + (isSearch(c) ? handler.count + " 个查询词组。" : "目标链接。") : missing) +
        (provider ? "网页服务按配置选中了 " + provider.provider + "。" : "没有记录到提供者选择。"),
      "网页工具通过运行环境中的网页服务发起调用。服务按配置查找已登记的提供者，提供者负责和具体接口通信。",
      [isSearch(c) ? "search" : "fetch","provider"],[handler,provider]);
    stage("http","发送网页请求", response ? "接口返回 " + response.status : sent ? "未见响应" : "未确认",
      "这次请求真正发出去了吗？", sent ? "提供者进入 POST 请求位置，路径为 " + sent.path + "。" +
        (response ? "收到了状态码 " + response.status + "。" : "未记录到 HTTP 响应。") : missing,
      "这里观察的是运行时与本地转发器间的请求。模拟模式由本地服务回答。接口返回成功仍需检查工具是否拿到了可用正文。",["http"],[sent,response]);
    stage("append","写入会话", c.result_seq == null ? "未见返回" : errorOf(c) ? "写入错误信息" : "已记录返回",
      "工具返回保存在哪里？", (write ? "会话已追加与这次调用关联的返回事件。" : c.result_seq ? "SDK 记录到了返回事件。" : missing) +
        (errorOf(c) ? "记录的是失败信息。" : c.sources ? "得到 " + c.sources.length + " 条候选链接。" :
          c.characters ? "读到 " + c.characters + " 个字符。" : ""),
      "工具批处理器将返回和原始调用关联，写入会话。此时还需要检查后面的请求是否携带它。",["append"],[write], c.result_seq && "SDK 通知");
  }
  stage("loop","判断是否继续", next ? "进入第 " + next + " 步" : last && trace.finish === "completed" ? "本轮结束" : "未见下一步",
    "谁决定循环继续或停止？", (settled ? "这一批工具" + (settled.concluded ? "要求结束。" : "未要求结束。") : "") +
      (loop ? (loop.end ? "已有结束信号，" : "没有结束信号，") + "待处理输入 " + loop.pending + " 条。" :
        next ? "后续确实进入了第 " + next + " 步。没有采集循环条件。" : "未采集循环判断。"),
    "运行时检查本步的结束信号和待处理输入。两者满足退出条件才跳出本轮。再次进入循环仍需经过下一步的准备检查。",
    settled ? ["settled","loop"] : ["loop"],[settled,loop], (next || last) && "SDK 通知");
  if (c) {
    stage("sent","核对下一次请求", nextRequest ? "第 " + c.request + " 次携带" : "未核实",
      "怎么证明它进入了请求？", (projected ? "第 " + projected.step + " 步组装的消息里有这条返回。" : "") +
        (nextRequest ? "转发器发现第 " + c.request + " 次请求首次携带它，工具、参数、内容摘要与错误标记均匹配。" : "没有一致的出站记录，不能确认已传递。"),
      "写入会话、构建消息和交给转发器是不同位置的观测。请求携带了信息，仍无法证明模型怎样理解它。",["assemble"],[projected], "请求核对");
  }
  return route;
}

function showPoint(box, point, imported) {
  const source = point.rows.length ? "运行时实测" : point.sdkLabel || "仅源码说明";
  box.replaceChildren(node("small", (imported ? "文件记录 · " : "") + source, "origin"),
    node("h3", point.question), node("p", point.fact, "observed"),
    node("b", "源码怎么做"), node("p", point.why));
  const refs = node("div", null, "references");
  for (const ref of point.refs) refs.append(sourceRef(ref));
  box.append(refs);
  if (point.rows.length) {
    const tech = disclosure("查看本次采集值", "raw");
    tech.append(node("pre", JSON.stringify(point.rows, null, 2)));
    box.append(tech);
  }
}

export function drawTrace(host, trace, options = {}) {
  const steps = [...new Set([...(trace.steps || []), ...trace.calls.map(c => c.step)])].sort((a,b) => a-b);
  if (!steps.length) {
    host.replaceChildren(message("没有可回放的执行步骤", "此记录缺少步骤和工具事件。"));
    return;
  }
  const tabs = node("div", null, "stepBar"), body = node("div", null, "study");
  const caption = node("div", null, "labCaption");
  const sampled = trace.internal?.length;
  caption.append(node("b", "执行路径"), node("small", (options.imported ? "本地文件 · " : "") +
    (sampled ? "含内部采集 · " + sampled + " 条事件" : "无内部采集 · 仅按已有记录解读")));
  host.replaceChildren(caption, tabs, body);
  const buttons = steps.map((step, i) => {
    const batch = trace.calls.filter(c => c.step === step);
    const btn = node("button");
    btn.append(node("small", "第 " + step + " 步"), node("b", title(batch, trace.replies?.find(r => r.step === step), trace, step)));
    btn.onclick = () => renderStep(i, batch.includes(options.first) ? options.first : batch[0]);
    tabs.append(btn);
    return btn;
  });

  function renderStep(i, call) {
    const step = steps[i], batch = trace.calls.filter(c => c.step === step);
    buttons.forEach((btn, n) => pressed(btn, n === i));
    const left = node("div", null, "canvas"), right = node("div", null, "insight");
    right.setAttribute("aria-live","polite");
    body.replaceChildren(left, right);
    const route = explain(trace, step, call, options);
    const bar = node("div", null, "mapTools");
    const setup = node("button", "插件如何注册？", "jump");
    bar.append(node("b", "第 " + step + " 步 · " + buttons[i].children[1].textContent), setup);
    left.append(bar);
    if (batch.length > 1) {
      const select = node("select");
      select.setAttribute("aria-label", "选择同一步内的调用");
      for (const c of batch) {
        const pos = trace.calls.indexOf(c);
        const option = node("option", options.labels?.[pos] || "第 " + (pos+1) + " 次调用");
        option.selected = c === call;
        select.append(option);
      }
      select.onchange = () => renderStep(i, batch[select.selectedIndex]);
      left.append(select);
    }
    const graph = node("div", null, "route" + (call ? "" : " short"));
    left.append(graph);
    const items = new Map([[route[0],setup]]);
    function choose(point) {
      for (const [p, btn] of items) pressed(btn, p === point);
      showPoint(right,point,options.imported);
    }
    setup.onclick = () => choose(route[0]);
    for (const [n, point] of route.slice(1).entries()) {
      const btn = node("button", null, "branch " + point.key);
      btn.append(node("b",point.name), node("span",point.value));
      btn.onclick = () => choose(point);
      items.set(point,btn);
      graph.append(btn);
      if (n < route.length - 2) {
        const arrow = node("span", ["→","→","↓","←","←","↓","→","→"][n], "connector");
        arrow.setAttribute("aria-hidden","true");
        graph.append(arrow);
      }
    }
    const footer = node("div",null,"mapFoot");
    footer.append(node("span", "选择节点查看本次数据和源码"));
    if (options.inspect && call) {
      const jump = node("button","查看工具返回 →","jump");
      jump.onclick = () => options.inspect(trace.calls.indexOf(call));
      footer.append(jump);
    } else if (i + 1 < steps.length) {
      const advance = node("button","下一步 →","jump");
      advance.onclick = () => buttons[i+1].click();
      footer.append(advance);
    }
    left.append(footer);
    if (options.lesson) {
      left.append(node("div", trace.report ?
        "本轮完成 · 补搜后读到社招详情，报告通过岗位校验。" :
        "本轮完成 · 文字回复没有岗位报告要求的结构，校验失败。", "verdict"));
    }
    choose(route.find(p => p.key === "decision"));
  }
  buttons[Math.max(0,steps.indexOf(options.initial))].click();
}
