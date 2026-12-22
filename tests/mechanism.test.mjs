import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { explain } from "../frontend/mechanism.js";

const sample = JSON.parse(readFileSync(new URL("../runtime/sample.json", import.meta.url)));
const point = (path, name) => path.find(p => p.key === name);

test("文字不触发补搜，工具分支展示真实的来源、返回与出站位置", () => {
  const plain = explain(sample.plain, 3, null, {lesson:true});
  assert.equal(point(plain,"lookup"), undefined);
  assert.equal(point(plain,"decision").value, "0 个调用");
  assert.equal(point(plain,"loop").value, "本轮结束");
  const run = sample.search;
  const path = explain(run, 3, run.calls[2], {lesson:true});
  assert.equal(point(path,"decision").value, "1 个调用");
  assert.equal(point(path,"provider").rows.at(-1).provider, "deepseek-search-api");
  assert.equal(point(path,"http").rows.at(-1).status, 200);
  assert.equal(point(path,"sent").value, "第 4 次携带");
});

test("只按调用编号取证，其他调用和旧记录不补造内部数据", () => {
  const trace = structuredClone(sample.search);
  const c = trace.calls[2];
  trace.internal = trace.internal.filter(e => e.id !== c.id);
  const path = explain(trace, 3, c);
  assert.equal(point(path,"provider").rows.length, 0);
  assert.equal(point(path,"http").value,"未确认");
  delete trace.internal;
  delete trace.replies;
  const old = explain(trace, 3, c);
  assert(old.every(p => !p.rows.length));
  assert.equal(point(old,"sent").value, "第 4 次携带");
  c.state = "回填不匹配";
  assert.equal(point(explain(trace, 3, c),"sent").value, "未核实");
});
