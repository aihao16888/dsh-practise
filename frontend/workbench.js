import { $, node, groups } from "./ui.js";

const demos = new Map();

// These are source references, not evidence that a particular internal branch ran.
const sourceRoot = "https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/";
const agent = "packages/core/agent-loop/src/agent.ts";
function mechanism(trace, call, following) {
  const strip = node("div", null, "flow");
  const note = node("div", null, "source");
  const stages = [
    ["提交任务", "Session.run", "python/sdk/src/deepseek_harness/api.py#L242-L279",
      "SDK 订阅会话通知，提交一次任务并收集运行事件。",
      trace.instruction || "旧记录未保存任务文本"],
    ["工具调用", call.tool, agent + "#L565-L579",
      "运行时从模型响应中提取工具调用，交给工具执行器。一次响应可以包含多个调用。",
      "Step " + call.step + " · " + call.id + " · 事件 " + call.call_seq],
    ["写入结果", call.result_seq != null ? "事件 " + call.result_seq : "未观测到",
      "packages/core/tools/src/batch.ts#L243-L266",
      "工具执行器用调用编号把返回消息和原调用关联，并向会话追加 tool/result。",
      call.result_seq != null ? call.id + " · " + call.state : "没有关联的 tool/result 事件"],
    ["请求回填", call.request ? "R" + call.request : "未观测到", agent + "#L706-L726",
      "运行时从会话生成消息列表。转发器用编号、参数和内容摘要检查工具结果是否随请求发出。",
      call.request ? "R" + call.request + " 首次出现 " + call.id + " · " + call.state : call.state],
    ["后续动作", following, agent + "#L357-L384",
      "运行时检查本步结束状态和待处理输入，再决定是否继续。后续调用只能说明执行顺序。",
      following + " · 本轮结束状态 " + (trace.finish || "未记录")]
  ];
  for (const [label, value, path, explanation, evidence] of stages) {
    const step = node("button", label);
    step.append(node("small", value));
    step.onclick = () => {
      for (const button of strip.children) button.setAttribute("aria-pressed", String(button === step));
      const link = node("a", "对照 " + path.split("/").at(-1) + " ↗");
      link.href = sourceRoot + path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      note.replaceChildren(node("b", "本次记录 · " + evidence), node("p", explanation), link);
    };
    strip.append(step);
  }
  strip.children[3].click();
  return [strip, note];
}

function resultIds(request) {
  if (!request) return [];
  return Array.isArray(request.results) ? request.results : Object.keys(request.results);
}

export function showLoop(trace, report, mode) {
  const {calls, requests, steps = [], finish} = trace;
  const panel = $("loop");
  panel.replaceChildren(node("b", "1 次提交 · " + steps.length + " 个 Step · " +
    requests.length + " 次模型请求 · " + calls.length + " 次工具调用 · " + (finish || "未记录结束状态")));
  if (trace.instruction) panel.append(node("p", "任务 · " + trace.instruction));
  if (report && ["demo", "social"].includes(mode)) {
    if (demos.size && demos.values().next().value.instruction !== trace.instruction) demos.clear();
    demos.set(mode, trace);
    const compare = node("div", null, "compare");
    for (const [key, label] of [["social","A · 首条社招"],["demo","B · 首条校招"]]) {
      const run = demos.get(key);
      const cell = node("div");
      cell.append(node("b", label));
      if (run) {
        const first = run.calls.find(c => c.tool === "web_fetch");
        const again = run.calls.find(c => c.step > first.step && c.tool === "web_search");
        cell.append(node("p", "R" + first.request + " 收到“" + first.terms.join("、") +
          "” · " + (again ? "补搜 " + again.args.queries.join("、") : "结束并生成报告") +
          " · 共 " + run.requests.length + " 次请求"));
      } else {
        cell.append(node("p", "点击上方对应的离线对照按钮，补齐另一组。"));
      }
      compare.append(cell);
    }
    panel.append(compare);
    if (demos.size === 2) panel.append(node("p",
      "首次差异出现在 C2 的详情。R3 带回不同的招聘类型，离线模型按预设规则决定是否补搜。"));
  }
  const layout = node("div", null, "inspector");
  const actions = node("div", null, "actionsList"), detail = node("div", null, "detail");
  actions.id = "actions";
  detail.setAttribute("aria-live", "polite");
  layout.append(actions, detail);
  const flow = node("div");
  if (calls.length) panel.append(flow, layout);
  else panel.append(node("p", "没有可关联的工具调用，可检查下方实际发出的请求。"));
  const jobs = Object.keys(groups).flatMap(group =>
    (report?.[group] || []).map(job => ({job, group})));
  const name = c => c.tool === "web_search" ? "搜索" : "读取详情";
  const history = node("div", null, "history");
  history.append(node("b", "每次模型请求带了哪些工具结果？"));
  const rows = requests.map((request, i) => {
    const ids = resultIds(request);
    const previous = resultIds(requests[i - 1]);
    const row = node("div", null, "request");
    row.append(node("b", "R" + (i + 1)));
    if (!ids.length) row.append(node("span", "无工具结果 · 可用工具 " + request.tools.join("、")));
    for (const id of ids) {
      const index = calls.findIndex(c => c.id === id);
      const chip = node("button", (previous.includes(id) ? "沿用 " : "新增 ") + id);
      chip.disabled = index < 0;
      if (index >= 0) chip.onclick = () => actions.children[index].click();
      row.append(chip);
    }
    const omitted = previous.filter(id => !ids.includes(id));
    if (omitted.length) row.append(node("span", "本次未携带 " + omitted.join("、")));
    history.append(row);
    return row;
  });
  panel.append(history, node("p", "高亮行是所选调用结果首次出现的请求。同一编号在后续请求中重复出现，表示携带了历史内容。Step 按 SDK 事件计数，一步可能调用多个工具。"));
  calls.forEach((call, index) => {
    const button = node("button", "Step " + call.step + " · " + name(call));
    button.append(node("small", call.id + " · " + call.state));
    actions.append(button);
    button.onclick = () => {
      for (const item of actions.children) item.setAttribute("aria-pressed", String(item === button));
      rows.forEach((row, i) => row.className = i + 1 === call.request ? "request selected" : "request");
      const search = call.tool === "web_search";
      const input = search ? call.args.queries?.join("、") : call.args.url;
      const output = search ? (call.sources ? call.sources.length + " 条候选链接" : "缺少来源信息") :
        (call.characters ? call.characters + " 字符" : "缺少可核对的详情") +
        (call.terms?.length ? " · 命中“" + call.terms.join("、") + "”" : "");
      detail.replaceChildren(node("h3", call.tool + " · " + call.id),
        node("p", "输入　" + (input || "未记录")),
        node("p", "返回　" + (call.state === "错误已回填" ? "工具报错" : output)));
      if (call.sources?.length) {
        const links = node("details");
        links.append(node("summary", "展开搜索返回的链接"));
        for (const url of call.sources) links.append(node("p", url));
        detail.append(links);
      }
      const evidence = jobs.find(item => item.job.url === call.args.url);
      if (evidence && call.characters) {
        const {job, group} = evidence;
        if (job.quote && group !== "pending") detail.append(node("blockquote", job.quote));
        detail.append(node("p", "最终分组　" + groups[group] + (job.reason ? " · " + job.reason : "")));
      }
      const destination = call.request ? "R" + call.request + " · " : "";
      detail.append(node("p", "回填　" + destination + call.state));
      const next = calls.find(c => c.step > call.step);
      const following = next ? calls.filter(c => c.step === next.step).map(name).join("、") :
        (finish === "completed" && report ? "生成最终报告" : "未观测到后续调用");
      flow.replaceChildren(...mechanism(trace, call, following));
      detail.append(node("p", "后续动作　" + following),
        node("small", "SDK 事件 " + call.call_seq + " → " + (call.result_seq ?? "缺失") +
          (call.event_ms != null ? " · 间隔 " + call.event_ms + " ms" : "")));
    };
  });
  if (calls.length) actions.children[Math.max(0, calls.findIndex(c => c.tool === "web_fetch"))].click();
  panel.append(node("p", "源码基线 694d7922，用于解释机制。页面展示 SDK 事件和转发前的请求摘要，无法据此断定模型的内部判断。"));
}
