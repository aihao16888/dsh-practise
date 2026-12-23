import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {guides,checks,historyExample,readingLabels,reviewStop} from "../frontend/source/guide.js";
import {chapters,chapterOf} from "../frontend/source/model.js";
import {readFileSync,existsSync} from "node:fs";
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

test("专题按职责唯一归类，跟读位置、题目和行内入口能对应",()=>{
  assert.deepEqual(chapters.flatMap(([, ...ids])=>ids).sort(),Object.keys(lessons).sort());
  assert.equal(chapters[chapterOf("request")][0],"请求组装");
  assert.equal(chapterOf("model"),chapterOf("branch"));
  assert.equal(chapterOf("result"),chapterOf("tools"));
  assert.equal(chapterOf("loop"),chapterOf("settled"));
  for(const [id,lesson] of Object.entries(lessons)){
    assert(guides[id].length>=2);
    assert.equal(readingLabels[id].length,guides[id].length);
    assert(guides[id][reviewStop[id]]);
    assert(checks[id].length===5&&[0,1].includes(checks[id][3]));
    for(const {at,src:[file,start,end,a,b],links} of guides[id]){
      if(at!==null)assert(at>=lesson.src[1]&&at<=lesson.src[2]);
      assert(start<=a&&a<=b&&b<=end);
      for(let i=start;i<=end;i++)assert(Object.hasOwn(files[file].lines,i),id+" "+file+" "+i);
      for(const [line,index] of Object.entries(links||{})){
        assert(start<=line&&line<=end&&guides[id][index]);
      }
    }
  }
  const derive=guides.request.find(g=>g.at===710);
  assert.match(files[derive.src[0]].lines[573],/deriveMessages/);
  assert.equal(replayPoint("request",{...initial,history:2}),null);
});

test("明确拒绝后不执行函数，错误结果仍可写入会话",()=>{
  const state={...initial,refused:true};
  assert.equal(nextNode("lookup",state),"result");
  assert(!pathFor(state).path.includes("invoke"));
  assert.equal(replayPoint("result",state),null);
  assert.equal(nextNode("lookup",initial),"invoke");
});

test("示例把事件、可见位置、消息和缓存增量分开",()=>{
  for(const [i,visible] of [[0,[1,2]],[1,[1,2,4]],[2,[1,2,5]]]){
    const {rows,nodes,read,reused}=historyExample(i);
    assert.deepEqual(nodes,visible);
    assert.deepEqual(rows.filter(r=>r.visible).map(r=>r.seq),visible);
    assert.equal(rows.length,4+i);
    assert.equal(read+reused,visible.length);
    assert.equal(reused,i===1?2:0);
  }
});

// Use the installed release for an isolated fixture. No model, provider or credentials.
test("用官方 Session 复核三次 deriveMessages，并检查旧数组与空消息",t=>{
  const req=createRequire(new URL("../runtime/package.json",import.meta.url));
  if(!existsSync(new URL("../runtime/node_modules/@deepseek-ai/dsh-session-store",import.meta.url))){
    return t.skip("未安装本机观察版");
  }
  const {Session}=req("@deepseek-ai/dsh-session-store");
  const {ArraySessionData}=req("@deepseek-ai/dsh-session-data");
  const data=new ArraySessionData({header:{id:"lesson"},inheritedEventCount:0,events:[]},{});
  const s=Session.fromData(data,{mode:"create"});
  const pos={turn:1,step:1}, append={surfaceOp:"append"};
  const text=value=>({type:"text",text:value});
  const result=value=>({...pos,message:{role:"tool",toolCallId:"A",content:[text(value)]}});
  function snapshot(stage){
    const messages=s.deriveMessages(), expected=historyExample(stage);
    assert.deepEqual([...s.surface.nodes],expected.nodes);
    assert.deepEqual(data.snapshotEvents().map(e=>e.type),expected.rows.map(r=>r.type));
    assert.deepEqual(messages.map(m=>m.role),stage?["user","assistant","tool"]:["user","assistant"]);
    return messages;
  }
  s.append("step/start",pos);
  s.append("user/message",{role:"user",content:[text("找深圳岗位")]},append);
  s.append("assistant/message",{...pos,message:{role:"assistant",content:[
    {type:"tool-call",id:"A",name:"web_search",arguments:"{}"}
  ]}},append);
  const call=s.append("tool/call",{...pos,callId:"A",name:"web_search",arguments:"{}"});
  const before=snapshot(0);
  const event=s.append("tool/result",result("返回 3 条岗位"),{...append,sourceEventSeqs:[call.seq]});
  const after=snapshot(1);
  assert.notEqual(before,after);
  assert.equal(before.length,2);
  assert.equal(before[1],after[1]);
  assert(Object.isFrozen(after[1]));
  s.append("tool/result",result("改成简短摘要"),{
    surfaceOp:{op:"replace",startSeq:event.seq,endSeq:event.seq},sourceEventSeqs:[event.seq]
  });
  const compact=snapshot(2);
  assert.equal(after[2].content[0].text,"返回 3 条岗位");
  assert.equal(compact[2].content[0].text,"改成简短摘要");
  s.append("assistant/message",{...pos,message:{role:"assistant",content:[]}},append);
  assert.equal(s.surface.nodes.length,4);
  assert.deepEqual(s.deriveMessages(),compact);
});
