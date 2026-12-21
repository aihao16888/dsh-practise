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

function card(job, demo) {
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
  return box;
}

function render(report, demo) {
  const count = report.included.length;
  const gap = report.shortfall ? "，还差 " + report.shortfall + " 个" : "，已达到期望数量";
  $("state").replaceChildren(node("b", "入选 " + count + " 个" + gap),
    node("p", report.summary), node("p", demo ? "固定演示数据，未联网。首条为校招，补搜后找到社招。" :
      "已核对来源与引文，请打开招聘原文复核资格和在招状态。"));
  const tabs = node("div", null, "tabs"), list = node("div");
  $("results").replaceChildren(tabs, list);
  for (const [key, label] of Object.entries(groups)) {
    const rows = report[key];
    const button = node("button", label + " " + rows.length);
    button.onclick = () => {
      for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab === button));
      list.replaceChildren(...rows.map(job => card(job, demo)));
      if (!rows.length) list.append(message("本组暂无岗位", "可查看其他分组或调整搜索条件。"));
    };
    tabs.append(button);
  }
  tabs.children[Math.max(0, Object.keys(groups).findIndex(k => report[k].length))].click();
}

async function search(data) {
  if (running) return;
  running = $("controls").disabled = true;
  const demo = data.mode === "demo";
  $("mode").textContent = demo ? "离线演示 · 深圳 · AI 应用工程师 · 3 年 · 1 个" :
    "联网 · 深圳 · " + data.role + " · " + data.years + " 年 · " + data.target + " 个";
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
        if (event.error) throw new Error(event.error);
        if (event.report) return render(event.report, demo);
      }
    }
  } catch (err) {
    const reason = err instanceof TypeError ? "请检查本机服务是否仍在运行。" : err.message;
    $("state").replaceChildren(node("div", "未完成搜索 · " + reason, "error"));
  } finally {
    running = $("controls").disabled = false;
  }
}

form.onsubmit = e => {
  e.preventDefault();
  const fields = form.elements;
  if (!fields.namedItem("role").value.trim()) return fields.namedItem("role").focus();
  query = {mode:"live", role:fields.namedItem("role").value.trim(), years:Number(fields.namedItem("years").value),
           target:Number(fields.namedItem("target").value)};
  $("terms").textContent = ["深圳", query.role, query.years + " 年经验", "期望 " + query.target + " 个"].join(" · ");
  dialog.showModal();
};
$("accept").onclick = () => { dialog.close(); search(query); };
$("cancel").onclick = () => dialog.close();
$("demo").onclick = () => search({mode:"demo"});
$("state").append(message("准备好搜索了", "点击「联网搜索」查询公开岗位，或用离线演示查看一条校招如何被排除。"));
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
