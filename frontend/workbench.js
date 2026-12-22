import { $, node, groups, disclosure, linkTo, view, message } from "./ui.js";

import { drawTrace } from "./mechanism.js";

const demos = new Map();
const sites = new Map([
  ["careers.tencent.com", "腾讯招聘"], ["jobs.bytedance.com", "字节跳动招聘"],
  ["talent.alibaba.com", "阿里巴巴招聘"], ["career.huawei.com", "华为招聘"],
  ["zhipin.com", "BOSS 直聘"], ["liepin.com", "猎聘"], ["zhaopin.com", "智联招聘"]
]);
const reasons = new Map([
  ["timeout", "请求超时。"], ["auth", "服务要求身份验证。"], ["denied", "服务拒绝了这次访问。"],
  ["limited", "请求过于频繁，服务限制了访问。"], ["missing", "服务未找到请求的资源。"]
]);
const search = c => c.tool === "web_search";
const failed = c => c.error === true || c.state === "错误已回填";
const ids = row => Array.isArray(row?.results) ? row.results : Object.keys(row?.results || {});

function site(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return sites.get(host) || host || "招聘页面";
  } catch { return "招聘页面"; }
}

function describe(calls) {
  const n = calls.filter(search).length, pages = calls.length - n;
  return [n && (n === 1 ? "搜索岗位" : "搜索 " + n + " 次"), pages && "读取 " + pages + " 个页面"]
    .filter(Boolean).join("、");
}

function labelsFor(calls, jobs) {
  const names = calls.map(c => {
    if (search(c)) return c.args.queries?.join("、") || "搜索岗位";
    const job = jobs.get(c.args.url)?.job;
    return job?.title ? [job.company || site(c.args.url), job.title].join(" · ") : site(c.args.url);
  });
  return names.map((name, i) => {
    if (names.indexOf(name) === names.lastIndexOf(name)) return name;
    const same = names.slice(0, i + 1).filter(n => n === name).length;
    return name + "（第 " + same + " 次）";
  });
}

function status(c) {
  if (failed(c)) return [search(c) ? "搜索失败" : "读取失败", "bad"];
  if (c.state === "未收到返回") return ["未返回", "warn"];
  if (c.state === "回填不匹配") return ["核对不符", "warn"];
  if (c.state !== "已回填") return ["待核对", "warn"];
  if (search(c)) return [c.sources ? c.sources.length + " 条链接" : "已返回", "ok"];
  return c.characters ? ["已读取", "ok"] : ["无可用正文", "warn"];
}

function delivery(c) {
  if (c.state === "回填不匹配") return "请求中的记录与工具返回不一致，无法确认模型收到了相同内容。";
  if (!c.request || !["已回填", "错误已回填"].includes(c.state))
    return "没有找到携带这条返回内容的模型请求。";
  return "第 " + c.request + " 次请求" + (failed(c) ?
    "带上了失败信息，没有带回这次" + (search(c) ? "搜索的结果。" : "读取的招聘正文。") :
    "带上了这次" + (search(c) ? "搜索" : "读取") + "的返回内容，已核对一致。");
}

function technical(trace, c) {
  const box = disclosure("技术详情与源码", "tech");
  const root = "https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/";
  const agent = "packages/core/agent-loop/src/agent.ts";
  const stages = [
    ["提交任务", "SDK 订阅会话通知，提交任务并收集事件。", "python/sdk/src/deepseek_harness/api.py#L242-L279"],
    ["提取调用", "从模型回复中提取一个或多个工具调用。", agent + "#L565-L579"],
    ["写入结果", "按调用编号关联返回消息，将它追加到会话。", "packages/core/tools/src/batch.ts#L243-L266"],
    ["发送请求", "从会话生成下一次请求的消息列表。", agent + "#L706-L726"],
    ["继续执行", "检查结束状态和待处理输入。", agent + "#L357-L384"]
  ];
  box.append(node("pre", [
    "工具　" + c.tool + "　" + c.id, "参数　" + JSON.stringify(c.args),
    "事件　" + c.call_seq + " → " + (c.result_seq ?? "未返回") +
      (c.event_ms == null ? "" : "　事件间隔 " + c.event_ms + " ms"),
    "核对　" + c.state + (c.request ? "　首次出现于第 " + c.request + " 次请求" : ""),
    "会话　" + (trace.finish || "未记录结束状态")
  ].join("\n")));
  for (const [label, detail, path] of stages) {
    const row = node("p");
    row.append(linkTo(label, root + path), node("span", detail));
    box.append(row);
  }
  box.append(node("small", "源码用于对照机制。运行记录能说明先后顺序，无法确认模型做出选择的原因。"));
  return box;
}

function showDetail(panel, trace, index, labels, jobs, report, openRequest) {
  const c = trace.calls[index], url = c.args.url;
  const [state, tone] = status(c);
  const head = node("div", null, "row");
  head.append(node("h3", labels[index]), node("span", state, "badge " + tone));
  panel.replaceChildren(head);
  const outcome = node("div", null, "outcome " + tone);
  if (failed(c)) {
    outcome.append(node("b", reasons.get(c.error_kind) || "这条记录没有保存具体的失败原因。"));
  } else if (search(c) && c.sources) {
    outcome.append(node("b", "找到 " + c.sources.length + " 条候选链接，还需读取详情才能核对岗位要求。"));
    if (c.sources.length) {
      const links = disclosure("查看候选来源");
      c.sources.forEach((href, i) => links.append(linkTo((i + 1) + ". " + site(href), href)));
      outcome.append(links);
    }
  } else if (c.characters) {
    outcome.append(node("b", "读到 " + c.characters + " 个字符" +
      (c.terms?.length ? "，包含“" + c.terms.join("、") + "”" : "") + "。"));
    const item = jobs.get(url);
    if (item) {
      const {job, group} = item;
      if (job.quote && group !== "pending") outcome.append(node("blockquote", job.quote));
      outcome.append(node("p", groups[group] + (job.reason ? " · " + job.reason : "")));
    }
  } else outcome.append(node("b", c.state === "未收到返回" ? "没有记录到工具返回。" : "缺少可核对的返回内容。"));
  if (url) outcome.append(linkTo("查看原页面", url));
  panel.append(outcome);
  const next = trace.calls.find(item => item.step > c.step);
  const batch = next ? trace.calls.filter(item => item.step === next.step) : [];
  const following = next ? "第 " + next.step + " 步，" + describe(batch) + "。" +
    (url && batch.some(other => other.args.url === url) ? "其中包括再次读取这个页面。" :
      batch.length === 1 ? (search(next) ? "搜索词为" : "来源为") + "「" + labels[trace.calls.indexOf(next)] + "」。" : "") :
    report ? "随后生成了岗位报告。" : "没有记录到后续工具调用。";
  for (const [heading, text] of [["发给模型的内容", delivery(c)], ["接下来的动作", following]]) {
    const part = node("div", null, "explain");
    part.append(node("b", heading), node("p", text));
    if (heading === "发给模型的内容" && trace.requests[c.request - 1]) {
      const jump = node("button", "查看这次请求 →", "jump");
      jump.onclick = () => openRequest(c.request - 1);
      part.append(jump);
    }
    panel.append(part);
  }
  panel.append(technical(trace, c));
}

function requestHistory(trace, labels, select) {
  const panel = $("history");
  panel.replaceChildren(node("p", "与上一次请求相比，沿用的结果来自历史记录，不会重复调用工具。"));
  if (!trace.requests.length) panel.append(message("没有请求记录", "本次未记录到发给模型的请求。"));
  const byId = new Map(trace.calls.map((c, i) => [c.id, i]));
  return trace.requests.map((req, i) => {
    const current = ids(req), prev = ids(trace.requests[i - 1]);
    const fresh = current.filter(id => !prev.includes(id));
    const old = current.filter(id => prev.includes(id));
    const dropped = prev.filter(id => !current.includes(id));
    const line = disclosure("第 " + (i + 1) + " 次请求", "request");
    const count = current.length ? "新增 " + fresh.length + " 条　沿用 " + old.length + " 条" : "尚无工具结果";
    line.children[0].append(node("span", count + (dropped.length ? "　移除 " + dropped.length + " 条" : "")));
    if (!current.length) line.append(node("p", "可用工具　" + (req.tools || []).map(t =>
      t === "web_search" ? "搜索岗位" : t === "web_fetch" ? "读取网页" : "其他工具").join("、")));
    for (const [title, list] of [["新增", fresh], ["沿用", old], ["未再携带", dropped]]) {
      if (!list.length) continue;
      const section = title === "新增" ? node("div") : disclosure(title + "的结果（" + list.length + "）");
      for (const id of list) {
        const j = byId.get(id), c = trace.calls[j];
        if (!c) { section.append(node("p", "未找到对应调用")); continue; }
        const [state, tone] = status(c);
        const button = node("button", null, "action");
        button.append(node("span", "第 " + c.step + " 步 · " + labels[j]), node("small", state, tone));
        button.onclick = () => select(j, true);
        section.append(button);
      }
      line.append(section);
    }
    panel.append(line);
    return line;
  });
}

function compare(trace, mode, report) {
  const panel = $("comparison");
  panel.replaceChildren();
  if (!report || !["social", "demo"].includes(mode)) return;
  if (demos.size && demos.values().next().value.instruction !== trace.instruction) demos.clear();
  demos.set(mode, trace);
  for (const [key, title] of [["social", "首条是社招"], ["demo", "首条是校招"]]) {
    const run = demos.get(key), cell = node("div");
    const first = run?.calls.find(c => !search(c));
    const again = first && run.calls.find(c => c.step > first.step && search(c));
    cell.append(node("b", title), node("p", first ?
      "第 " + first.request + " 次请求带上“" + first.terms.join("、") + "”，" +
      (again ? "随后补搜“" + again.args.queries.join("、") + "”。" : "随后生成报告。") :
      "展开「编辑任务」，运行这组演示来对比。"));
    panel.append(cell);
  }
}

export function showLoop(trace, report, mode) {
  const {calls, requests} = trace;
  $("overview").hidden = false;
  $("welcome").hidden = true;
  $("composer").open = false;
  $("composer").className = "editing";
  $("taskPreview").textContent = trace.instruction || "这份记录没有保存任务文字";
  if (mode === "file" && trace.instruction && $("task").value === $("task").defaultValue) {
    $("task").value = trace.instruction;
  }
  view("loop");
  const jobs = new Map();
  for (const group of Object.keys(groups)) {
    for (const job of report?.[group] || []) jobs.set(job.url, {job, group});
  }
  const labels = labelsFor(calls, jobs);
  const n = calls.filter(search).length, errors = calls.filter(failed).length;
  $("metrics").replaceChildren(node("span", "搜索 " + n + " 次"), node("span", "读取网页 " + (calls.length - n) + " 次"),
    node("span", "模型请求 " + requests.length + " 次"));
  if (errors) $("metrics").append(node("span", errors + " 次失败", "bad"));
  compare(trace, mode, report);
  const panel = $("loop"), list = node("div", null, "timeline"), detail = node("div", null, "detail");
  detail.setAttribute("aria-live", "polite");
  panel.replaceChildren(list, detail);
  const steps = new Map(), buttons = [];
  const rows = requestHistory(trace, labels, select);
  function openRequest(index) {
    view("history");
    rows.forEach((row, i) => row.open = i === index);
    rows[index].children[0].focus();
    rows[index].scrollIntoView({block:"nearest"});
  }
  function select(index, jump = false) {
    view("loop");
    const c = calls[index];
    for (const [step, section] of steps) section.open = step === c.step;
    buttons.forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === index)));
    rows.forEach((row, i) => row.open = i + 1 === c.request);
    showDetail(detail, trace, index, labels, jobs, report, openRequest);
    if (jump) {
      buttons[index].focus({preventScroll:true});
      $("views").scrollIntoView({block:"start"});
    }
  }
  if (!calls.length) {
    drawTrace($("map"), trace, { imported: mode === "file" });
    view("map");
    panel.replaceChildren(message("没有记录到工具调用", "可在「模型看到了什么」中查看本次请求。"));
    return;
  }
  calls.forEach((c, i) => {
    if (!steps.has(c.step)) {
      const batch = calls.filter(item => item.step === c.step);
      const section = disclosure("第 " + c.step + " 步　" + describe(batch), "step");
      if (batch.some(failed)) section.children[0].append(node("small", "有失败", "bad"));
      steps.set(c.step, section);
      list.append(section);
    }
    const button = node("button", null, "action");
    const [state, tone] = status(c);
    button.id = "action-" + i;
    button.append(node("span", labels[i]), node("small", state, tone));
    button.onclick = () => {
      select(i);
      if (window.matchMedia?.("(max-width:700px)").matches) detail.scrollIntoView({block:"nearest"});
    };
    steps.get(c.step).append(button);
    buttons.push(button);
  });
  const first = calls.find(failed) || calls.find(c => !search(c)) || calls[0];
  select(calls.indexOf(first));
  drawTrace($("map"), trace, { imported: mode === "file", initial: first.step, first,
    labels, inspect: index => select(index, true) });
  view("map");
}
