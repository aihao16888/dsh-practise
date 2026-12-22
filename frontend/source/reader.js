import { chapters, lessons, initial, nextNode, pathFor, replayPoint } from "./model.js";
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

function sourceHTML(item,files,state) {
  const [file,lo,hi,x,y]=item.src, data=files[file], spans=[[x,y],...(item.also||[])];
  const lines=Array.from({length:hi-lo+1},(_,i)=>data.lines[lo+i]);
  const pad=Math.min(...lines.filter(s=>s.trim()).map(s=>s.match(/^\s*/)[0].length));
  const focus=item===lessons.branch?(state.call?572:569):item===lessons.loop?(pathFor(state).stop?382:383):null;
  const body=lines.map((line,i)=>{
    const n=i+lo, hot=spans.some(([a,b])=>a<=n&&n<=b);
    const link=item.picks?.find(([a,b])=>a<=n&&n<=b)?.[2];
    const tag=link?"button":"div";
    return `<${tag} class="line ${hot?"hot":""} ${focus===n?"target-line":""}" ${link?'data-jump="'+link+'" title="查看'+lessons[link].title+'"':""}><span class="num">${n}</span><span>${highlight(line.slice(pad))}</span></${tag}>`;
  }).join("");
  const path=data.path.split("/");
  return `<div class="filebar"><span>TS</span><b title="${data.path}">${path.at(-1)}</b><small>${path[2]}</small><a target="_blank" rel="noopener" href="https://github.com/deepseek-ai/deepseek-harness/blob/${revision}/${data.path}#L${lo}-L${hi}">L${lo}–${hi} ↗</a></div>
    <div class="listing" tabindex="0" aria-label="官方源码节选">${body}</div>
    <div class="foot"><span class="hotspot">L${x}${y===x?"":"–"+y}</span><code>${item.fn}</code><button data-license>MIT 许可</button></div>`;
}

function controls(id,state) {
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
      return choice("prepared","已准备专用调用","没有","有")+fig(pill("request"),"选择模型调用入口",pill(state.prepared?"preparedCall.stream":"llm.stream"));
    case "tools":
      return choice("multiple","同一条回复里的调用数","1 个","2 个")+fig(pill("call A")+(state.multiple?pill("call B"):""),"一次批次分派",pill("tools.execute"))+result("calls.length",String(n));
    case "lookup":
      return fig(pill("name")+pill("agent")+pill("toolStep"),"source.get",pill("ToolDefinition"))+result("source.reject","另查拒绝条件");
    case "invoke":
      return fig(pill("arguments")+pill("exec"),"await tool.execute",pill("返回内容"))+result("bodyInvoked","调用前置为 true");
    case "result":
      return fig(pill("调用 A")+pill("返回内容"),"按 callId 关联",pill("tool/result · A"))+result("sourceEventSeqs","指向调用事件");
    case "settled":
      return choice("concluded","工具批次要求结束","否","是")+fig(pill("result.concluded"),"返回给外层循环",pill(state.concluded?"completed":"null"));
    case "loop":
      return call+(state.call?choice("concluded","工具批次要求结束","否","是"):"")+choice("pending","最后一次检查时，待处理消息数","0 条","1 条")+
        result("turnEnds",end?"completed":"null")+result("nextStep.length === 0",String(!state.pending))+result("两项同时成立",stop?"退出本轮":"继续准备");
    case "request":
      return fig(pill("session"),"deriveMessages()",pill("messages"))+result("toolHistory()","单独加入请求");
  }
}

export function startReader(host, files, onPractice) {
  const q=s=>host.querySelector(s);
  const tabs=chapters.map(([label,key],i)=>`<button data-jump="${key}" data-chapter="${i}"><span>0${i+1}</span>${label}</button>`).join("");
  const head=(icon,name,wide)=>`<div class="pane-title">${svgIcon(icon)}${name}${wide?`<button data-wide="${wide}" aria-label="展开或还原${name}" title="展开或还原">${svgIcon("expand")}</button>`:""}</div>`;
  host.innerHTML=`<div class="topic"><h1>Agent Loop</h1><div class="chapters" aria-label="源码主题">${tabs}</div>
    <button class="verify" data-verify>${svgIcon("play")}用岗位案例验证</button></div>
    <div class="smalltabs"><button data-pane="graph">架构</button><button data-pane="code">源码</button><button data-pane="why">推演</button></div>
    <div class="panes" data-pane="why">
      <section class="graph">${head("map","运行架构","graph")}<div class="canvas"></div>
        <div class="foot"><span class="active-key">当前节点</span><span class="path-key">推演路径</span><span>其他分支</span></div></section>
      <section class="code">${head("code","官方源码","code")}<div class="source-body"></div></section>
      <section class="why">${head("lens","源码解析")}<div class="explain"></div><div class="follow"></div></section>
    </div>
    <dialog class="license"><button data-close>关闭</button><h2>DeepSeek Harness</h2><pre></pre></dialog>`;
  q(".license pre").textContent=document.querySelector("#notice").textContent;
  let id="branch", state={...initial};
  function render(){
    const item=lessons[id], key=nextNode(id,state);
    q(".canvas").innerHTML=diagram(id,state);
    q(".source-body").innerHTML=sourceHTML(item,files,state);
    const point=replayPoint(id,state);
    const available=!!point;
    q("[data-verify]").innerHTML=svgIcon("play")+(available?"用岗位案例验证":"查看标准案例");
    q("[data-verify]").title=available?"打开第 "+point.step+" 步的对应记录":"当前条件缺少配对记录，打开标准案例的响应分支";
    q(".explain").scrollTop=0;
    q(".explain").innerHTML=`<h2>${item.question}</h2><p>${item.note}</p>
      <div class="labhead"><span>条件推演</span><button data-reset title="恢复初始条件">${svgIcon("reset")} 重置</button></div>
      <div class="controls" aria-live="polite">${controls(id,state)}</div>
      <details><summary>这段代码的边界</summary><p>${item.caveat}</p></details>`;
    q(".follow").innerHTML=!key?'<button data-enable><span>此分支未启用</span>加入工具调用 →</button>':key==="exit"?'<button data-jump="branch"><span>本轮结束</span>回到响应分支 ↺</button>':
      `<button data-jump="${key}"><span>接下来</span>${lessons[key].title} →</button>`;
    host.querySelectorAll("[data-chapter]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.chapter===item.chapter)));
    host.querySelectorAll("button[data-pane]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pane===q(".panes").dataset.pane)));
    const listing=q(".listing"),hot=q(".hot");
    listing.scrollTop=Math.max(0,hot.offsetTop-listing.clientHeight*.26);
  }
  function go(key) {
    if(!Object.hasOwn(lessons,key))return;
    id=key;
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
    } else if(d.flag){
      const pos=q(".explain").scrollTop;
      state[d.flag]=Boolean(+d.value);
      render();
      q(".explain").scrollTop=pos;
      q('[data-flag="'+d.flag+'"][data-value="'+d.value+'"]').focus({preventScroll:true});
    } else if("reset" in d){state={...initial};render()}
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
