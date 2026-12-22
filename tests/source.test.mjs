import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initial,lessons,pathFor,nextNode,replayPoint} from "../frontend/source/model.js";
import {diagram} from "../frontend/source/diagram.js";
import {project} from "../frontend/trace.js";

const read=name=>JSON.parse(readFileSync(new URL("../runtime/"+name,import.meta.url)));
const pair=read("sample.json"),files=read("excerpts.json");

test("回复、批次结束标志与待处理输入共同决定正常路径",()=>{
  for(const call of [false,true])for(const concluded of [false,true])for(const pending of [false,true]){
    const state={...initial,call,concluded,pending};
    const {path,stop}=pathFor(state);
    assert.equal(nextNode("branch",state),call?"tools":"loop");
    assert.equal(stop,(!call||concluded)&&!pending);
    assert.equal(nextNode("loop",state),stop?"exit":"request");
    assert.equal(path.includes("result"),call);
    assert.equal(path.includes("lookup"),call);
    if(call)assert(path.indexOf("invoke")<path.indexOf("result"));
    else assert.equal(nextNode("invoke",state),null);
  }
});

test("只对齐已采集的场景，额外输入、双调用和要求提前结束时没有配对",()=>{
  for(const call of [false,true]){
    const state={...initial,call};
    for(const id of Object.keys(lessons)){
      const point=replayPoint(id,state);
      if(!point)continue;
      const hit=project(pair[point.group]).find(e=>e.step===point.step&&e.k===point.k);
      assert(hit,id+" "+JSON.stringify(state));
      if(id==="loop")assert.equal(hit.route,call?"request":"exit");
      if(id==="branch")assert.equal(hit.ids.length,Number(call));
    }
    assert.equal(replayPoint("loop",{...state,pending:true}),null);
  }
  assert.equal(replayPoint("request",initial).step,4);
  assert.equal(replayPoint("branch",{...initial,multiple:true}),null);
  assert.equal(replayPoint("loop",{...initial,concluded:true}),null);
  assert.equal(replayPoint("invoke",{...initial,call:false}),null);
  assert.equal(replayPoint("model",initial),null);
});


test("九个架构节点都有实际源码行，交叉引用可定位",()=>{
  const graph=diagram("branch",initial);
  assert.equal(Object.keys(lessons).length,9);
  for(const [id,item] of Object.entries(lessons)){
    assert(graph.includes('data-node="'+id+'"'));
    const [f,lo,hi,a,b]=item.src;
    for(let i=lo;i<=hi;i++)assert(Object.hasOwn(files[f].lines,i));
    for(const [l,h] of [[a,b],...(item.also||[])])assert(l>=lo&&l<=h&&h<=hi);
    for(const [l,h,key] of item.picks||[])assert(l>=lo&&h<=hi&&lessons[key]);
  }
  assert.match(files[0].lines[579],/result.concluded/);
  assert.match(files[3].lines[394],/tool.execute/);
  assert.match(files[2].lines[256],/tool\/result/);
});
