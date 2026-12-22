import { $, groups, node, message } from "./ui.js";
import { showLoop } from "./workbench.js";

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
  $("report").hidden = false;
  const count = report.included.length;
  const gap = report.shortfall ? "，还差 " + report.shortfall + " 个" : "，已达到期望数量";
  $("state").replaceChildren(node("b", "入选 " + count + " 个" + gap),
    node("p", report.summary), node("p", demo ? "虚构岗位，未联网。可在上方回放中查看本次工具调用。" :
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
  $("report").hidden = true;
  $("openTrace").disabled = true;
  $("fileError").textContent = "";
  $("loop").replaceChildren(node("p", "完成后展示本次调用和请求。"));
  const demo = data.mode !== "live";
  $("mode").textContent = demo ? (data.mode === "demo" ? "B · 首条校招" : "A · 首条社招") + " · 深圳 · 1 个" :
    "联网 · 深圳 · 经验门槛低于 5 年 · " + data.target + " 个";
  $("results").replaceChildren();
  $("trace").replaceChildren();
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
        if (event.path) $("trace").textContent = "模型请求 " + event.requests + " 次 · 搜索 " +
          searches + " 次 · 读取 " + reads + " 次 · 本地记录 " + event.path;
        if (event.trace) {
          $("progress").replaceChildren();
          showLoop(event.trace, event.report, data.mode);
        }
        if (event.error) throw new Error(event.error);
        if (event.report) return render(event.report, demo, event.trace);
      }
    }
  } catch (err) {
    if (!$("actions")) $("loop").replaceChildren(node("p", "本次未取得可回放记录。"));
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
fetch("/config").then(r => r.json()).then(cfg => {
  $("config").className = "ready";
  $("config").textContent = cfg.configured ? "本机已配置密钥" : cfg.mac ? "联网时输入密钥" : "本机未配置密钥";
  $("keyHint").textContent = cfg.configured ? "使用本机已配置的密钥。" : cfg.mac ?
    "下一步将在 Mac 系统弹窗中输入密钥，仅本次使用。" : "请在启动服务前配置 DEEPSEEK_API_KEY。";
  $("controls").disabled = false;
  $("accept").disabled = !cfg.configured && !cfg.mac;
}).catch(() => {
  $("config").textContent = "本机服务未连接";
  $("progress").replaceChildren(message("请启动本机服务", "在项目根目录双击 Start-Jobs.command。"));
});

$("openTrace").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file || running) return;
  $("file").value = "";
  $("report").hidden = true;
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
    $("mode").textContent = "本地回放 · " + (trace.live ? "联网记录" : "离线记录") + " · " + (trace.start || "");
    $("trace").textContent = "仅在本页读取，未重新调用模型。";
    $("results").replaceChildren();
    if (report) render(report, !trace.live, trace);
    else $("progress").replaceChildren(node("p", "这次记录未通过校验，请查看下方的调用过程。"));
  } catch {
    $("fileError").textContent = "请选择 runs/jobs 下的 trace.json 文件（最大 5 MB）。";
    $("loop").replaceChildren();
    $("results").replaceChildren();
    $("mode").textContent = "";
    $("trace").textContent = "";
    $("report").hidden = true;
  } finally {
    $("controls").disabled = $("openTrace").disabled = false;
  }
};
