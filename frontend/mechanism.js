import { $, node, message } from "./ui.js";
import { revision, nodes, edges, groups, project, firstDifference } from "./trace.js";

const lanes = [["会话 / 控制","startup branch settled loop"],["模型请求","request model"],
  ["工具 / 服务","tools lookup invoke provider http result"]];
const viewers = new WeakMap();
let assets;

async function readAssets() {
  const [ui, code] = await Promise.all([fetch("/examples/"),fetch("/excerpts.json")]);
  if (!ui.ok || !code.ok) throw Error("未能读取检查器或源码。");
  // Reuse only the inspector controls. The example's scripts and generated runs never load.
  const template = document.createElement("template");
  const markup = await ui.text();
  template.innerHTML = markup.slice(markup.indexOf('<div class="toolbar">'),markup.indexOf('<script src="viewer.js">'));
  return {template,sourceFiles:await code.json()};
}

function prepare(root, pair, origin) {
  const q = s=>root.querySelector(s);
  const help = node("button","?","info");
  help.dataset.act = "help";
  help.title = "数据来源与使用说明";
  q(".toolbar").append(help);
  q("[data-act=only]").textContent="仅本步";
  const legend = q(".legend");
  legend.innerHTML = "<span>选中</span><span>本步已过</span><span>其余</span>" +
    (pair?'<span class="contrast">对照分支</span>':"")+
    '<div class="grow"></div><div class="hint">拖动平移 · 再点切换访问</div>';
  const notes = [
    "橙色标出选中的访问，节点右上角是全程访问次数。紫色虚线表示同一步的对照分支。连线展示逻辑关系，轨道按采集顺序排列，启动注册合并为一次访问。",
    "输入和返回是为学习提取的字段。JSON 展示对应的观察记录。高亮标记相关代码，不能证明逐行执行。灰色节点没有当前访问的证据。",
    "点击节点或轨道定位，重复点击切换访问。用检查器里的链接追踪同一调用。双击背景复位，在图上聚焦后可按左右键逐步回放。",
    "对照实验使用真实 SDK 和模拟模型、网页。源码固定在下方提交。导入记录仅在本机展示，未经独立验证。"
  ];
  root.querySelectorAll("dialog p").forEach((p,i)=>p.textContent=notes[i]);
  q("dialog a").href="https://github.com/deepseek-ai/deepseek-harness/tree/"+revision;
  q("dialog a").textContent="deepseek-ai/deepseek-harness @ "+revision.slice(0,8);
  if (!pair) {
    root.querySelectorAll('.toolbar label,.vs,[data-act="swap"],[data-act="delta"],[data-mode="diff"]').forEach(el=>el.hidden=true);
    q(".toolbar").prepend(node("strong",origin,"origin"));
  }
}

async function mount(host,traces,options={}) {
  viewers.get(host)?.stop?.();
  const token = {};
  viewers.set(host,token);
  const current = Object.keys(traces)[0], compare = Object.keys(traces)[1];
  const trace = traces[current];
  const runs = Object.fromEntries(Object.entries(traces).map(([key,t])=>[key,project(t)]));
  if (!runs[current].length) {
    host.replaceChildren(message("这份记录缺少可定位的事件", "请在「执行过程」或「模型看到了什么」核对现有数据。"));
    return;
  }
  const start=compare ? firstDifference(runs[current],runs[compare]) :
    runs[current].findIndex(e=>e.step===options.initial && e.k==="branch");
  assets ??= readAssets().catch(err=>{assets=null;throw err});
  const {template,sourceFiles} = await assets;
  if (viewers.get(host)!==token) return;
  const frame=node("div"), root=frame.attachShadow({mode:"open"});
  const css=node("link");
  css.rel="stylesheet";
  css.href="/examples/style.css";
  root.append(css, template.content.cloneNode(true));
  prepare(root,compare,(options.imported?"导入回放 · ":"")+(trace.internal?.length?"内部采集":"仅 SDK 事件"));
  host.replaceChildren(frame);
  const viewer=globalThis.mountInspector(root,{
    revision,sourceFiles,nodes,edges,groups,lanes,runs,traces,current,compare,
    scenarios:compare?{search:"文字 ＋ 搜索指令",plain:"只返回文字"}:{run:"本次查询"},
    initial:Math.max(0,start),delta:firstDifference,
    inspect:options.inspect && (id=>{const i=trace.calls.findIndex(c=>c.id===id);if(i>=0) options.inspect(i)})
  });
  viewers.set(host,viewer);
  host.onpanelhide=viewer.stop;
  host.onpanelshow=viewer.refresh;
  css.onload=viewer.refresh;
}

export function drawTrace(host,trace,options={}) {
  return mount(host,{run:trace},options).catch(()=>{
    host.replaceChildren(message("无法定位运行记录", "请核对记录格式与本机服务。"));
  });
}

export function workspace(jobs) {
  viewers.get($(jobs?"sample":"map"))?.stop?.();
  $("workspace").hidden=!jobs;
  $("lesson").hidden=jobs;
  $("learn").setAttribute("aria-pressed",String(!jobs));
  $("jobs").setAttribute("aria-pressed",String(jobs));
  $("rerun").hidden=$("labStatus").hidden=jobs;
  $("config").hidden=!jobs;
  viewers.get($(jobs?"map":"sample"))?.refresh?.();
}

export function initLesson() {
  $("learn").onclick=()=>workspace(false);
  $("jobs").onclick=()=>workspace(true);
  async function load(run) {
    $("rerun").disabled=true;
    $("labStatus").textContent=run?"本机运行中 · 模拟模型和岗位":"加载实测记录…";
    try {
      const response=await fetch("/experiment",run?{
        method:"POST",headers:{"Content-Type":"application/json","X-Jobs":"1"},body:"{}"
      }:{});
      const {search,plain,error}=await response.json();
      if (!response.ok) throw Error(error||"读取失败");
      await mount($("sample"),{search,plain});
      $("labStatus").textContent=(run?"本机":"内置")+(search.internal?.length?"实测":" SDK 事件")+" · 模拟模型和岗位";
    } catch(err) {
      $("labStatus").textContent="加载失败 · "+err.message;
    } finally { $("rerun").disabled=false }
  }
  $("rerun").onclick=()=>load(true);
  return load(false);
}
