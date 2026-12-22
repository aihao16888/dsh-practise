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
