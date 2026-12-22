import assert from "node:assert/strict";
import { readFileSync,existsSync } from "node:fs";
import test from "node:test";
import { project,firstDifference,nodes } from "../frontend/trace.js";

const read=name=>JSON.parse(readFileSync(new URL("../runtime/"+name,import.meta.url)));
const pair=read("sample.json"), sources=read("excerpts.json");
const search=project(pair.search), plain=project(pair.plain);
const event=(rows,k,step)=>rows.find(e=>e.k===k&&e.step===step);

test("两次实测从第三步的调用块分岔，交换方向也能找到同一处",()=>{
  for (const [left,right,count] of [[search,plain,1],[plain,search,0]]){
    const e=left[firstDifference(left,right)];
    assert.equal(e.k,"branch");
    assert.equal(e.step,3);
    assert.equal(e.output["toolCalls.length"],count);
    assert.deepEqual(e.input,{text:"我会继续搜索","收到的详情":"校园招聘"});
    assert.equal(e.route,count?"tools":"loop");
    assert.equal(event(left,"loop",3).route,count?"request":"exit");
  }
  assert.equal(plain.filter(e=>e.k==="request").length,3);
  assert.equal(search.filter(e=>e.k==="request").length,5);
});

test("编号、序号和耗时变化不触发差异，真实输入变化能提前定位",()=>{
  const other=JSON.parse(JSON.stringify(pair.search).replaceAll('"C1"','"other-id"'));
  other.calls[0].event_ms=1000;
  other.internal.forEach(e=>e.seq+=7);
  assert.equal(firstDifference(search,project(other)),-1);
  other.calls[0].args.queries=["修改后的关键词"];
  assert.equal(search[firstDifference(search,project(other))].step,1);
});

test("用同一调用关联服务、状态、会话写入和下一次出站内容",()=>{
  const c=pair.search.calls[2], path=search.filter(e=>e.call_id===c.id);
  assert.equal(event(path,"provider",3).raw.provider,"deepseek-search-api");
  assert.equal(path.find(e=>e.tag==="响应").raw.status,200);
  assert.equal(event(path,"result",3).output["首次携带"],"第 4 次请求");
  assert(event(search,"request",4).ids.includes(c.id));
  assert.equal(event(search,"request",4).output["新增"],"搜索岗位");
  assert.equal(event(search,"request",4).output["沿用"],2);
  const partial=structuredClone(pair.search);
  partial.internal=partial.internal.filter(e=>e.kind!=="provider"||e.id!==c.id);
  partial.requests[3].results=partial.requests[3].results.filter(id=>id!==c.id);
  const rows=project(partial);
  assert.equal(event(rows,"provider",3),undefined);
  assert.equal(event(rows,"result",3).output["首次携带"],"未核实");
});

test("标准 SDK 与历史记录不补造内部事件或分支",()=>{
  const old=structuredClone(pair.search);
  delete old.internal;
  const sdk=project(old);
  assert(sdk.every(e=>e.origin==="SDK 通知"));
  assert(!sdk.some(e=>["provider","lookup","loop","http"].includes(e.k)));
  assert.equal(event(sdk,"branch",3).route,undefined);
  delete old.replies;
  assert(!project(old).some(e=>e.k==="branch"));
  assert.equal(event(project(old),"result",3).output["首次携带"],"第 4 次请求");
  old.calls[2].state="回填不匹配";
  assert.equal(event(project(old),"result",3).output["首次携带"],"未核实");
});

test("源码范围完整，高亮覆盖执行条件，安装观察版时逐行比对 npm 源文件",()=>{
  const locations=Object.values(nodes).map(n=>n.slice(4,9)).concat(search.filter(e=>e.location).map(e=>e.location));
  for (const [f,lo,hi,x,y] of locations){
    assert(lo<=x&&x<=y&&y<=hi);
    for(let i=lo;i<=hi;i++)assert(Object.hasOwn(sources[f].lines,i));
  }
  assert.match(sources[0].lines[569],/toolCalls.length === 0/);
  assert.match(sources[0].lines[382],/turnEnds && this.inbox.nextStep.length === 0/);
  const base=new URL("../runtime/node_modules/@deepseek-ai/",import.meta.url);
  if(existsSync(base))for(const file of sources){
    const [,,pkg,,name]=file.path.split("/");
    const lines=readFileSync(new URL("dsh-"+pkg+"/src/"+name,base),"utf8").split("\n");
    for(const [i,s] of Object.entries(file.lines))assert.equal(lines[i-1],s);
  }
});
