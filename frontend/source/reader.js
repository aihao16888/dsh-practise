import { guides,checks,historyExample,readingLabels,reviewStop } from "./guide.js";
import { chapterOf,chapters, lessons, initial, nextNode, pathFor, replayPoint } from "./model.js";
import { diagram } from "./diagram.js";
import { revision } from "../trace.js";

const symbols={
  map:"M3 3h7v6H3zM14 15h7v6h-7zM6 9v9h8M10 6h8v9",
  code:"M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18",
  lens:"M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7 10h6M10 7v6",
  expand:"M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6",
  play:"M6 3v18l15-9z",reset:"M4 10a8 8 0 1 1 1 7M4 4v6h6"
};
const svgIcon=key=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${symbols[key]}"/></svg>`;
const escapeHTML=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function highlight(s) {
  const tokens=/(\/\/.*$|'[^']*'|"[^"]*"|\b(?:if|else|const|async|await|return|for|of|try|catch|let|throw|true|false|null|undefined|this)\b|\b\d+\b|\b[\w$]+(?=\())/g;
  return s.split(tokens).map((word,i)=>{
    if(i%2===0)return escapeHTML(word);
    const tone=word.startsWith("//")?"comment":/^['"]/.test(word)?"literal":/^[0-9]/.test(word)?"number":
      s.includes(word+"(")?"func":"keyword";
    return '<span class="'+tone+'">'+escapeHTML(word)+'</span>';
  }).join("");
}

function sourceHTML(item,files,state,stops) {
  const [file,lo,hi,x,y]=item.src, data=files[file], spans=[[x,y],...(item.also||[])];
  const lines=Array.from({length:hi-lo+1},(_,i)=>data.lines[lo+i]);
  const pad=Math.min(...lines.filter(s=>s.trim()).map(s=>s.match(/^\s*/)[0].length));
  const focus=item===lessons.branch?(state.call?572:569):item===lessons.loop?(pathFor(state).stop?382:383):null;
  const body=lines.map((line,i)=>{
    const n=i+lo, hot=spans.some(([a,b])=>a<=n&&n<=b);
    const link=item.picks?.find(([a,b])=>a<=n&&n<=b)?.[2];
    const local=item.links?.[n];
    const target=local??(stops.includes(item)?-1:stops.findIndex(g=>g.at===n));
    const tag=link||target>=0?"button":"div";
    const read=target<0?"":'data-read="'+target+'" title="进入实现 · '+stops[target].fn+'"';
    return `<${tag} class="line ${target>=0?"readable":""} ${hot?"hot":""} ${focus===n?"target-line":""}" ${read} ${link?'data-jump="'+link+'" title="查看'+lessons[link].title+'"':""}><span class="num">${n}</span><span>${highlight(line.slice(pad))}</span></${tag}>`;
  }).join("");
  const path=data.path.split("/");
  return `<div class="filebar"><span>TS</span><b title="${data.path}">${path.at(-1)}</b><small>${path[2]}</small><a target="_blank" rel="noopener" href="https://github.com/deepseek-ai/deepseek-harness/blob/${revision}/${data.path}#L${lo}-L${hi}">L${lo}–${hi} ↗</a></div>
    <div class="listing" tabindex="0" aria-label="官方源码节选">${body}</div>
    <div class="foot"><span class="hotspot">L${x}${y===x?"":"–"+y}</span><code>${item.fn}</code><button data-license>MIT 许可</button></div>`;
}

function historyTable(stage,selected){
  const {nodes,rows,read,reused}=historyExample(stage);
  const row=rows[selected]||rows[3];
  const variants=["工具返回前","结果已追加","替换成摘要"];
  return `<div class="choice"><div role="group" aria-label="调整对话记录">${variants.map((v,i)=>`<button data-stage="${i}" aria-pressed="${i===stage}">${v}</button>`).join("")}</div></div>
    <div class="transcript"><div class="thead"><span>会话日志 · ${rows.length} 条</span><span>消息 · ${nodes.length} 条</span></div>
    ${rows.map(r=>`<button data-row="${r.seq}" aria-pressed="${r.seq===row.seq}" class="${r.visible?"included":"omitted"}"><span>${r.label}</span><span>${r.visible?"→":"–"}</span><span>${r.visible?r.role:"不进入"}</span></button>`).join("")}</div>
    <div class="reason"><b>${row.type}</b>　${row.reason}</div>
    <div class="cache">${stage===2?"旧缓存失效":reused?"复用 "+reused+" 条":"首次整理"} · 本次处理 ${read} 个位置<button data-read="3">为什么？</button></div>`;
}

function guidePanel(id,index){
  const list=guides[id], stop=list[index];
  return `<div class="guide-list" role="group" aria-label="选择要跟读的实现">${list.map((s,i)=>`<button data-read="${i}" title="${s.fn}" aria-pressed="${index===i}">${readingLabels[id][i]}</button>`).join("")}</div>
    <div class="ref-label">${stop.fn} · L${stop.src[3]}</div><h2>${stop.title}</h2><p>${stop.why}</p><div class="illustration">${stop.example}</div>
    <div class="turnpage"><button data-read="${index-1}" ${index?"":"disabled"}>← 上一处</button><span>${index+1} / ${list.length}</span>${index+1<list.length?`<button data-read="${index+1}">下一处 →</button>`:'<button data-mode="example">回到例子 →</button>'}</div>`;
}
function checkPanel(id,answer){
  const [question,one,two,correct,why]=checks[id];
  return `<h2>${question}</h2>${[one,two].map((label,i)=>`<button data-answer="${i}" aria-pressed="${answer===i}">${label}</button>`).join("")}
    <div role="status">${answer===null?"":`<div class="illustration"><strong>${answer===correct?"判断正确":"再看一下条件"}</strong><p>${why}</p></div><button data-read="${reviewStop[id]}">对照实现 →</button>`}</div>`;
}

function controls(id,state,row) {
  const {end,stop}=pathFor(state);
  const choice=(key,name,a,b)=>`<div class="choice"><div>${name}</div><div role="group" aria-label="${name}">${[a,b].map((label,i)=>`<button data-flag="${key}" data-value="${i}" aria-pressed="${state[key]===!!i}">${label}</button>`).join("")}</div></div>`;
  const pill=(name,dim=false)=>`<code class="pill ${dim?"dim":""}">${name}</code>`;
  const fig=(a,op,b)=>`<div class="figure"><div>${a}</div><small>${op}</small><div>${b}</div></div>`;
  const result=(name,value)=>`<div class="outcome"><code>${name}</code><b>${value}</b></div>`;
  const n=state.multiple?2:1;
  const call=choice("call","模型回复","只有文字","文字 + 调用");
  switch(id) {
    case "branch":
      return call+fig(pill("“我会继续”",true)+(state.call?pill("tool-call"):""),"filter · 只保留工具块",state.call?pill("toolCalls  × "+n):pill("toolCalls  [ ]",true))+
        result("length === 0",state.call?"false · 继续分派":"true · 返回完成");
    case "model":
      return choice("prepared","有提前准备好的模型入口吗？","没有","有")+fig(pill("请求对象"),state.prepared?"使用已准备的入口":"回到默认模型服务",pill(state.prepared?"preparedCall.stream":"llm.stream"))+result("分段返回","“我会” + “继续”");
    case "tools":
      return choice("multiple","同一条回复里的调用数","1 个","2 个")+fig(pill("搜索甲公司")+(state.multiple?pill("搜索乙公司"):""),"一次批次分派",pill("tools.execute"))+result("calls.length",String(n));
    case "lookup":
      return choice("refused","已找到搜索工具，是否明确拒绝？","允许","拒绝")+fig(pill("搜索工具")+pill("当前智能体"),"按名称和本步范围查找",pill(state.refused?"返回错误，跳过执行":"拿到定义，继续检查"))+result("source.reject",state.refused?"有拒绝原因":"未拒绝");
    case "invoke":
      return fig(pill("搜索词 · 深圳岗位")+pill("环境 · 取消信号"),"交给工具的 execute 函数",pill("搜索结果"))+result("bodyInvoked","已进入调用阶段");
    case "result":
      return fig(pill("搜索甲公司 · A")+pill(state.refused?"拒绝原因":"3 条岗位"),"沿用调用编号 A",pill(state.refused?"错误结果 · A":"搜索结果 · A"))+result("sourceEventSeqs","指向启动记录");
    case "settled":
      return state.refused?result("工具被拒绝","本例没有结束信号"):choice("concluded","工具批次要求结束","否","是")+fig(pill("result.concluded"),"返回给外层循环",pill(state.concluded?"completed":"null"));
    case "loop":
      return call+(state.call&&!state.refused?choice("concluded","工具批次要求结束","否","是"):"")+choice("pending","最后一次检查时，待处理消息数","0 条","1 条")+
        result("turnEnds",end?"completed":"null")+result("nextStep.length === 0",String(!state.pending))+result("两项同时成立",stop?"退出本轮":"继续准备");
    case "request":
      return historyTable(state.history,row);
  }
}

export function startReader(host, files, onPractice) {
  const q=s=>host.querySelector(s);
  const tabs=chapters.map(([label,key],i)=>`<button data-jump="${key}" data-chapter="${i}"><span>0${i+1}</span>${label}</button>`).join("");
  const head=(icon,name,wide)=>`<div class="pane-title">${svgIcon(icon)}${name}${wide?`<button data-wide="${wide}" aria-label="展开或还原${name}" title="展开或还原">${svgIcon("expand")}</button>`:""}</div>`;
  host.innerHTML=`<div class="topic"><h1>Agent Loop</h1><div class="chapters" aria-label="源码主题">${tabs}</div>
    <button class="verify" data-verify>${svgIcon("play")}用岗位案例验证</button></div>
    <div class="smalltabs"><button data-pane="graph">架构</button><button data-pane="code">源码</button><button data-pane="why">解析</button></div>
    <div class="panes" data-pane="why">
      <section class="graph">${head("map","运行架构","graph")}<div class="canvas"></div>
        <div class="foot"><span class="active-key">当前节点</span><span class="path-key">推演路径</span><span>其他分支</span></div></section>
      <section class="code">${head("code","官方源码","code")}<div class="source-body"></div></section>
      <section class="why">${head("lens","源码解析")}<div class="explain"></div><div class="follow"></div></section>
    </div>
    <dialog class="license"><button data-close>关闭</button><h2>DeepSeek Harness</h2><pre></pre></dialog>`;
  q(".license pre").textContent=document.querySelector("#notice").textContent;
  let id="request",state={...initial},mode="example",detail=0,row=3,answer=null;
  function render(){
    const item=lessons[id], key=nextNode(id,state);
    q(".canvas").innerHTML=diagram(id,state);
    const reading=mode==="guide";
    const stop=guides[id][detail];
    const active=reading?stop:item;
    const back=reading?'<button class="back" data-mode="example">← 返回 '+item.fn+' 调用处</button>':"";
    q(".source-body").innerHTML=back+sourceHTML(active,files,state,guides[id]);
    const point=replayPoint(id,state);
    const available=!!point;
    q("[data-verify]").innerHTML=svgIcon("play")+(available?"用岗位案例验证":"查看标准案例");
    q("[data-verify]").title=available?"打开第 "+point.step+" 步的对应记录":"当前条件缺少配对记录，打开标准案例的响应分支";
    q(".explain").scrollTop=0;
    const toggle=`<div class="switch-mode">${[["example","看例子"],["guide","跟读源码"],["check","自测"]].map(([key,name])=>`<button data-mode="${key}" aria-pressed="${mode===key}">${name}</button>`).join("")}</div>`;
    const first=guides[id][0];
    const prompt=id==="request"?"进入 deriveMessages()":readingLabels[id][0]+" · "+first.fn;
    const explain=`<h2>${id==="request"&&state.history!==1?"哪些记录会交给模型？":item.question}</h2><p>${item.note}</p>
      <div class="labhead"><button class="open-read" data-read="0">${prompt} ↗</button><button data-reset title="恢复初始条件">${svgIcon("reset")} 重置</button></div>
      <div class="controls" aria-live="polite">${controls(id,state,row)}</div>
      <details><summary>这段代码的边界</summary><p>${item.caveat}</p></details>`;
    q(".explain").innerHTML=toggle+(mode==="check"?checkPanel(id,answer):reading?guidePanel(id,detail):explain);
    q(".follow").innerHTML=!key&&state.call&&state.refused?'<button data-allow><span>工具已被拒绝</span>允许执行 →</button>':!key?'<button data-enable><span>此分支未启用</span>加入工具调用 →</button>':key==="exit"?'<button data-jump="branch"><span>本轮结束</span>回到响应分支 ↺</button>':
      `<button data-jump="${key}"><span>下个节点</span>${lessons[key].title} →</button>`;
    host.querySelectorAll("[data-chapter]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.chapter===chapterOf(id))));
    host.querySelectorAll("button[data-pane]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pane===q(".panes").dataset.pane)));
    const listing=q(".listing"),hot=q(".hot");
    listing.scrollTop=Math.max(0,hot.offsetTop-listing.clientHeight*.26);
  }
  function go(key) {
    if(!Object.hasOwn(lessons,key))return;
    id=key;mode="example";detail=0;answer=null;row=3;
    render();
  }
  function select(key,chapter=false){
    if(chapter&&key==="tools")state.call=true;
    go(key);
    if(location.hash!=="#source/"+key)location.hash="source/"+key;
  }
  host.addEventListener("click",event=>{
    const el=event.target.closest("button,[data-node]");
    if(!el)return;
    const d=el.dataset;
    if(d.node||d.jump) {
      select(d.node||d.jump,"chapter" in d);
      if(d.node)q('[data-node="'+id+'"]').focus({preventScroll:true});
    } else if(d.mode || d.read!==undefined || d.answer!==undefined || d.stage!==undefined || d.row!==undefined){
      const pos=q(".explain").scrollTop;
      if(d.mode)mode=d.mode;
      if(d.read!==undefined){detail=+d.read;mode="guide"}
      if(d.answer!==undefined)answer=+d.answer;
      if(d.stage!==undefined){state.history=+d.stage;row=state.history+3}
      if(d.row!==undefined)row=+d.row;
      if(el.closest(".code")&&mode==="guide"){q(".panes").dataset.pane="why";q(".panes").dataset.wide=""}
      render();
      if(d.stage!==undefined||d.row!==undefined)q(".explain").scrollTop=pos;
    } else if(d.flag){
      const pos=q(".explain").scrollTop;
      state[d.flag]=Boolean(+d.value);
      if(d.flag==="refused"&&state.refused){state.multiple=false;state.concluded=false}
      if(d.flag==="multiple"&&state.multiple)state.refused=false;
      render();
      q(".explain").scrollTop=pos;
      q('[data-flag="'+d.flag+'"][data-value="'+d.value+'"]').focus({preventScroll:true});
    } else if("reset" in d){state={...initial};row=3;render()}
    else if("allow" in d){state.refused=false;render()}
    else if("enable" in d){state.call=true;render()}
    else if("verify" in d)onPractice(replayPoint(id,state));
    else if(d.pane){q(".panes").dataset.pane=d.pane;render()}
    else if(d.wide){const p=q(".panes");p.dataset.wide=p.dataset.wide===d.wide?"":d.wide;render()}
    else if("license" in d)q(".license").showModal();
    else if("close" in d)q(".license").close();
  });
  host.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&!q(".license").open){q(".panes").dataset.wide="";render()}
    if(["Enter"," "].includes(event.key)&&event.target.dataset.node){
      event.preventDefault();select(event.target.dataset.node);q('[data-node="'+id+'"]').focus();
    }
  });
  go(id);
  return {go,current:()=>id,fromPair(key,group){
    state={...initial,call:group==="search"};
    go(key);
  }};
}
