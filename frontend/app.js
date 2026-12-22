import { $, groups, node, message, view } from "./ui.js";
import { initLesson, workspace } from "./mechanism.js";
import { showLoop } from "./workbench.js";

initLesson(loadConfig);
const form = $("search"), dialog = $("confirm");
let query, running = false;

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
    const jump = node("button", "查看第 " + match.step + " 步的依据", "jump");
    jump.onclick = () => {
      view("loop");
      const item = $("action-" + calls.indexOf(match));
      item.click();
      item.focus();
      $("replay-title").scrollIntoView({block:"start"});
    };
    box.append(jump);
  }
  return box;
}

function render(report, demo, trace) {
  $("reportTab").hidden = false;
  const count = report.included.length;
  const gap = report.shortfall ? "，还差 " + report.shortfall + " 个" : "，已达到期望数量";
  $("state").replaceChildren(node("b", "入选 " + count + " 个" + gap),
    node("p", report.summary), node("p", demo ? "虚构岗位，未联网。可切换到执行过程查看详情。" :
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

function resetRun() {
  $("composer").className = "";
  $("overview").hidden = $("reportTab").hidden = true;
  $("trace").open = false;
  view("loop");
}

$("mapTab").onclick = () => view("map");
$("processTab").onclick = () => view("loop");
$("contextTab").onclick = () => view("history");
$("reportTab").onclick = () => view("report");

async function search(data) {
  if (running) return;
  running = $("controls").disabled = true;
  resetRun();
  $("openTrace").disabled = true;
  $("fileError").textContent = "";
  $("loop").replaceChildren(node("p", "完成后展示本次调用和请求。"));
  const demo = data.mode !== "live";
  $("mode").textContent = demo ? (data.mode === "demo" ? "模拟 · 首条校招" : "模拟 · 首条社招") : "联网搜索";
  $("results").replaceChildren();
  $("trace").hidden = true;
  const progress = node("div", "正在连接本机服务…", "progress");
  $("progress").replaceChildren(progress);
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
        if (event.path) {
          $("trace").hidden = false;
          $("recordPath").textContent = event.path;
        }
        if (event.trace) {
          $("progress").replaceChildren();
          showLoop(event.trace, event.report, data.mode);
        }
        if (event.error) throw new Error(event.error);
        if (event.report) return render(event.report, demo, event.trace);
      }
    }
  } catch (err) {
    if ($("overview").hidden) $("composer").open = true;
    const reason = err instanceof TypeError ? "请检查本机服务是否仍在运行。" : err.message;
    $("progress").replaceChildren(node("div", "未完成运行 · " + reason, "error"));
  } finally {
    running = $("controls").disabled = $("openTrace").disabled = false;
  }
}

function submit(mode) {
  const task = $("task").value.trim();
  if (!task) {
    $("task").setCustomValidity("请填写岗位研究任务");
    $("task").reportValidity();
    return;
  }
  if (mode !== "live") return search({mode, task});
  query = {mode, task, target:Number(form.elements.namedItem("target").value)};
  $("terms").textContent = [task, "深圳 · 最低经验要求低于 5 年 · 期望 " + query.target + " 个"].join("\n");
  dialog.showModal();
}
$("task").oninput = () => $("task").setCustomValidity("");
form.onsubmit = e => { e.preventDefault(); submit("live"); };
$("accept").onclick = () => { dialog.close(); return search(query); };
$("cancel").onclick = () => dialog.close();
$("social").onclick = () => submit("social");
$("demo").onclick = () => submit("demo");
function loadConfig() {
  return fetch("/config").then(r => r.json()).then(cfg => {
    $("config").className = "ready";
    $("engineInfo").textContent = cfg.observer ? "已检测到本机采集模块。新任务将尝试记录函数执行路径。" :
      "本机使用标准 SDK。需要内部采集时，在项目根目录使用 Node 24.22.3 或更高的 24.x 版本运行一次 npm --prefix runtime install，再刷新页面。";
    $("config").textContent = cfg.configured ? "本机已配置密钥" : cfg.mac ? "联网时输入密钥" : "本机未配置密钥";
    $("keyHint").textContent = cfg.configured ? "使用本机已配置的密钥。" : cfg.mac ?
      "下一步将在 Mac 系统弹窗中输入密钥，仅本次使用。" : "请在启动服务前配置 DEEPSEEK_API_KEY。";
    $("controls").disabled = false;
    $("accept").disabled = !cfg.configured && !cfg.mac;
  }).catch(() => {
    $("config").textContent = "本机服务未连接";
    $("progress").replaceChildren(message("请启动本机服务", "在项目的 Python 环境中运行 python -m jobs.web。"));
  });
}

$("openTrace").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file || running) return;
  $("file").value = "";
  workspace(true);
  const wasDisabled = $("controls").disabled;
  resetRun();
  $("progress").replaceChildren();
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
    $("mode").textContent = trace.live ? "本地回放 · 联网记录" : "本地回放 · 模拟记录";
    $("trace").hidden = true;
    $("results").replaceChildren();
    if (report) render(report, !trace.live, trace);
    else $("progress").replaceChildren(node("p", "这份记录没有通过校验的岗位报告，仍可查看执行过程。"));
  } catch {
    $("fileError").textContent = "请从本机运行目录选择有效的 trace.json 文件（最大 5 MB）。";
    $("loop").replaceChildren();
    $("results").replaceChildren();
    $("mode").textContent = "";
    $("trace").hidden = true;
    resetRun();
    $("composer").open = true;
  } finally {
    $("controls").disabled = wasDisabled;
    $("openTrace").disabled = false;
  }
};
