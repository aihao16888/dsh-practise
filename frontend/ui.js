const $ = id => document.getElementById(id);
const groups = {included: "入选", pending: "待核验", excluded: "已排除"};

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

export { $, groups, node, message };

export function linkTo(label, href) {
  let url;
  try { url = new URL(href); } catch { return node("span", label); }
  if (url.protocol !== "https:" || url.username || url.password) return node("span", label);
  const link = node("a", label + " ↗");
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

export function view(active) {
  for (const [tab, panel] of [["mapTab","map"], ["processTab","loop"], ["contextTab","history"], ["reportTab","report"]]) {
    const el=$(panel);
    if (!el.hidden && panel!==active) el.onpanelhide?.();
    el.hidden = active !== panel;
    if (!el.hidden) el.onpanelshow?.();
    $(tab).setAttribute("aria-pressed", String(active === panel));
  }
}

export function disclosure(label, css) {
  const el = node("details", null, css);
  el.append(node("summary", label));
  return el;
}
