"use strict";
const $ = id => document.getElementById(id);
const form = $("search"), dialog = $("confirm");
const groups = {included: "入选", pending: "待核验", excluded: "已排除"};
let query, running = false;

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = Array.isArray(text) ? text.join("、") : String(text);
  return el;
}

function message(title, detail) {
  const box = node("div", null, "empty");
  box.append(node("b", title), node("p", detail));
  return box;
}

function card(job, demo, trace) {
  const box = node("article"), row = node("div", null, "row");
  let url;
  try { url = new URL(job.url); } catch { /* No link for malformed URLs. */ }
  row.append(node("h3", job.title || url?.hostname || "岗位详情"));
  if (!demo && url?.protocol === "https:" && !url.username && !url.password) {
    const link = node("a", "查看招聘原文 ↗");
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    row.append(link);
  }
  if (demo) row.append(node("span", "虚构岗位", "badge"));
  box.append(row);
  const info = [job.company, job.city, job.experience].filter(Boolean);
  if (info.length) box.append(node("p", info.join(" · ")));
  for (const [field, label] of [["reason","原因"],["required","必备"],["preferred","加分"]]) {
    if (job[field]) box.append(node("p", label + "　" + [].concat(job[field]).join("、")));
  }
  if (job.quote) box.append(node("blockquote", job.quote));
  const calls = trace?.calls || [];
  const match = calls.findLast(c => c.args?.url === job.url && c.characters) ||
    calls.find(c => c.sources?.includes(job.url));
  if (match) {
    const jump = node("button", "查看工具调用 · Step " + match.step, "jump");
    jump.onclick = () => {
      const item = $("actions").children[calls.indexOf(match)];
      item.click();
      item.focus();
      $("replay-title").scrollIntoView({block:"start"});
    };
    box.append(jump);
  }
  return box;
}

function render(report, demo, trace) {
  const count = report.included.length;
  const gap = report.shortfall ? "，还差 " + report.shortfall + " 个" : "，已达到期望数量";
  $("state").replaceChildren(node("b", "入选 " + count + " 个" + gap),
    node("p", report.summary), node("p", demo ? "虚构岗位，未联网。可在下方回放中查看本次工具调用。" :
      "已核对来源与引文，请打开招聘原文复核资格和在招状态。"));
  const tabs = node("div", null, "tabs"), list = node("div");
  $("results").replaceChildren(tabs, list);
  for (const [key, label] of Object.entries(groups)) {
    const rows = report[key];
    const button = node("button", label + " " + rows.length);
    button.onclick = () => {
      for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab === button));
      list.replaceChildren(...rows.map(job => card(job, demo, trace)));
      if (!rows.length) list.append(message("本组暂无岗位", "可查看其他分组或调整搜索条件。"));
    };
    tabs.append(button);
  }
  tabs.children[Math.max(0, Object.keys(groups).findIndex(k => report[k].length))].click();
}

async function search(data) {
  if (running) return;
  running = $("controls").disabled = true;
  $("openTrace").disabled = true;
  $("fileError").textContent = "";
  $("loop").replaceChildren(node("p", "完成后展示本次调用和请求。"));
  const demo = data.mode !== "live";
  $("mode").textContent = demo ? (data.mode === "demo" ? "B · 首条校招" : "A · 首条社招") + " · 深圳 · 1 个" :
    "联网 · 深圳 · " + data.role + " · " + "经验门槛低于 5 年 · " + data.target + " 个";
  $("results").replaceChildren();
  $("trace").replaceChildren();
  const progress = node("div", "正在连接本机服务…", "progress");
  $("state").replaceChildren(progress);
  let searches = 0, reads = 0;
  try {
    const response = await fetch("/search", {
      method:"POST", headers:{"Content-Type":"application/json", "X-Jobs":"1"},
      body:JSON.stringify(data)
    });
    if (!response.ok) throw new Error((await response.json()).error || "本机服务异常");
    const stream = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    while (true) {
      const {value, done} = await stream.read();
      if (done) throw new Error("连接中断，请检查本地运行记录，避免重复计费。");
      const lines = (buffer + value).split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.status) progress.textContent = event.status;
        if (event.tool) {
          if (event.tool === "web_search") searches++;
          if (event.tool === "web_fetch") reads++;
          progress.textContent = "运行中 · 已发起 " + searches + " 次搜索，" + reads + " 次详情读取";
        }
        if (event.path) $("trace").textContent = "模型请求 " + event.requests + " 次 · 搜索 " +
          searches + " 次 · 读取 " + reads + " 次 · 本地记录 " + event.path;
        if (event.trace) showLoop(event.trace, event.report, data.mode);
        if (event.error) throw new Error(event.error);
        if (event.report) return render(event.report, demo, event.trace);
      }
    }
  } catch (err) {
    if (!$("actions")) $("loop").replaceChildren(node("p", "本次未取得可回放记录。"));
    const reason = err instanceof TypeError ? "请检查本机服务是否仍在运行。" : err.message;
    $("state").replaceChildren(node("div", "未完成搜索 · " + reason, "error"));
  } finally {
    running = $("controls").disabled = $("openTrace").disabled = false;
  }
}

form.onsubmit = e => {
  e.preventDefault();
  const fields = form.elements;
  if (!fields.namedItem("role").value.trim()) return fields.namedItem("role").focus();
  query = {mode:"live", role:fields.namedItem("role").value.trim(),
           target:Number(fields.namedItem("target").value)};
  $("terms").textContent = ["深圳", query.role, "最低经验要求低于 5 年", "期望 " + query.target + " 个"].join(" · ");
  dialog.showModal();
};
$("accept").onclick = () => { dialog.close(); search(query); };
$("cancel").onclick = () => dialog.close();
$("social").onclick = () => search({mode:"social"});
$("demo").onclick = () => search({mode:"demo"});
$("state").append(message("准备好搜索了", "点击「联网搜索」查询公开岗位，或依次运行两组离线对照，比较读取详情后的动作。"));
fetch("/config").then(r => r.json()).then(cfg => {
  $("config").className = "ready";
  $("config").textContent = cfg.configured ? "本机已配置密钥" : cfg.mac ? "联网时输入密钥" : "本机未配置密钥";
  $("keyHint").textContent = cfg.configured ? "使用本机已配置的密钥。" : cfg.mac ?
    "下一步将在 Mac 系统弹窗中输入密钥，仅本次使用。" : "请在启动服务前配置 DEEPSEEK_API_KEY。";
  $("controls").disabled = false;
  $("accept").disabled = !cfg.configured && !cfg.mac;
}).catch(() => {
  $("config").textContent = "本机服务未连接";
  $("state").replaceChildren(message("请启动本机服务", "在项目根目录双击 Start-Jobs.command。"));
});

const demos = new Map();

function showLoop(trace, report, mode) {
  const {calls, requests, steps = [], finish} = trace;
  const panel = $("loop");
  panel.replaceChildren(node("b", "1 次提交 · " + steps.length + " 个 Step · " +
    requests.length + " 次模型请求 · " + calls.length + " 次工具调用 · " + (finish || "未记录结束状态")));
  if (report && ["demo", "social"].includes(mode)) {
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
  }
  const layout = node("div", null, "inspector");
  const actions = node("div", null, "actionsList"), detail = node("div", null, "detail");
  actions.id = "actions";
  detail.setAttribute("aria-live", "polite");
  layout.append(actions, detail);
  if (calls.length) panel.append(layout);
  else panel.append(node("p", "没有可关联的工具调用，可检查下方实际发出的请求。"));
  const jobs = Object.keys(groups).flatMap(group =>
    (report?.[group] || []).map(job => ({job, group})));
  const name = c => c.tool === "web_search" ? "搜索" : "读取详情";
  const history = node("div", null, "history");
  history.append(node("b", "每次模型请求带了哪些工具结果？"));
  const rows = requests.map((request, i) => {
    const ids = Array.isArray(request.results) ? request.results : Object.keys(request.results);
    const row = node("div", null, "request");
    row.append(node("b", "R" + (i + 1)));
    if (!ids.length) row.append(node("span", "无工具结果 · 可用工具 " + request.tools.join("、")));
    for (const id of ids) {
      const index = calls.findIndex(c => c.id === id);
      const chip = node("button", id);
      chip.disabled = index < 0;
      if (index >= 0) chip.onclick = () => actions.children[index].click();
      row.append(chip);
    }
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
      detail.append(node("p", "后续动作　" + following),
        node("small", "SDK 事件 " + call.call_seq + " → " + (call.result_seq ?? "缺失") +
          (call.event_ms != null ? " · 间隔 " + call.event_ms + " ms" : "")));
    };
  });
  if (calls.length) actions.children[Math.max(0, calls.findIndex(c => c.tool === "web_fetch"))].click();
  panel.append(node("p", "回填核对调用编号、参数与结果摘要。后续动作按实际步骤展示，无法据此断定模型的内部判断。"));
}

$("openTrace").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file || running) return;
  $("file").value = "";
  $("controls").disabled = $("openTrace").disabled = true;
  try {
    if (file.size > 5000000) throw new Error();
    const trace = JSON.parse(await file.text());
    if (!Array.isArray(trace.calls) || !Array.isArray(trace.requests) ||
        typeof trace.live !== "boolean" || trace.calls.length > 200 || trace.requests.length > 100)
      throw new Error();
    const report = trace.verified ? trace.report : null;
    showLoop(trace, report, "file");
    $("fileError").textContent = "";
    $("mode").textContent = "本地回放 · " + (trace.live ? "联网记录" : "离线记录") + " · " + (trace.start || "");
    $("trace").textContent = "仅在本页读取，未重新调用模型。";
    $("results").replaceChildren();
    if (report) render(report, !trace.live, trace);
    else $("state").replaceChildren(node("p", "这次记录未通过校验，请查看下方的调用过程。"));
  } catch {
    $("fileError").textContent = "请选择 runs/jobs 下的 trace.json 文件（最大 5 MB）。";
    $("loop").replaceChildren();
    $("results").replaceChildren();
    $("mode").textContent = "";
    $("trace").textContent = "";
    $("state").replaceChildren(node("p", "未载入有效记录。"));
  } finally {
    $("controls").disabled = $("openTrace").disabled = false;
  }
};
