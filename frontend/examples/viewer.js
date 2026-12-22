'use strict';
// Shared by the five standalone teaching fixtures and the measured job-search runs.
globalThis.mountInspector = function mountInspector(root,config){
const {revision,sourceFiles,nodes,edges,scenarios,runs,groups:optionsLayout}=config;
const live=Boolean(config.traces);
const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={
  map:'M3 3h7v6H3zM14 15h7v6h-7zM6 9v9h8M10 6h8v9',
  source:'M8 6l-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
  data:'M3 6h18M3 12h18M3 18h18M8 3v6m9 0v6M6 15v6',
  sdk:'M4 6l6 6-6 6m9 0h7',turn:'M4 10a8 8 0 1 1 1 7M4 4v6h6',step:'M5 4l12 8-12 8zM20 4v16',
  request:'M5 3h10l4 4v14H5zM8 11h8m-8 4h6',model:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',branch:'M4 4v7a3 3 0 0 0 3 3h13m-4-4 4 4-4 4M7 14c6 0 3-8 10-8h3',
  retry:'M4 11a8 8 0 1 1 2 7M4 4v7h7m1-3v5l3 2',tools:'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  read:'M3 5h7l2 3h9v12H3zM7 12h10m-10 4h7',result:'M20 6v10H4m5-5-5 5 5 5',
  idle:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0m5 0 3 3 5-6'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
$$('.icon').forEach(el=>el.innerHTML=icon(el.dataset.icon));

Object.assign(paths,{startup:paths.sdk,loop:paths.turn,settled:paths.step,lookup:paths.map,invoke:paths.read,provider:paths.data,http:paths.retry});
let a=config.current||'B',b=live?config.compare:'W',idx=config.initial??7,inspect=runs[a][idx].k,mode=b?'diff':'io',only=false,zoom=1,dx=0,dy=0,timer=null,hideSame=false;
const rows=()=>runs[a],cur=()=>rows()[idx],selected=()=>cur().k===inspect?cur():null;
function match(e){
 if(!e||!b)return null;
 return runs[b].find(z=>z.k===e.k&&z.step===e.step&&z.attempt===e.attempt)||null;
}
const hits=k=>rows().map((e,i)=>e.k===k?i:-1).filter(i=>i>=0);
function diagram(){
 let used=new Set(rows().map(e=>e.k)),done=new Set(rows().slice(0,idx+1).map(e=>e.k));
 let s='<svg viewBox="0 0 665 566" xmlns="http://www.w3.org/2000/svg" aria-label="Agent Loop 调用与数据流"><defs>';
 const colors=['#b6c1d1','#108779','#db7400','#7996ad','#8662bc'];
 colors.forEach((c,i)=>s+='<marker id="arr'+i+'" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+c+'"/></marker>');
 s+='</defs>';
 for(let [x,y,w,h,label,c] of optionsLayout || [[14,10,622,109,'01    SDK   /   AGENT LOOP','#e9eef8'],[14,148,622,257,'02    MODEL   /   CONTROL FLOW','#edf1f6'],[14,441,406,105,'03    TOOL EXECUTION','#e3f2ee']]){
 s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="15" fill="'+c+'" fill-opacity=".68" stroke="#cdd7e3" stroke-dasharray="4 4"/><text x="'+(y===441?x+230:x+12)+'" y="'+(y+21)+'" fill="#576e89" font-family="monospace" font-weight="bold" font-size="13">'+label+'</text>';
 }
 let labels='';
 const highlight=selected();
 const alternate=match(highlight);

 const contrast=alternate?.route;
 const inStep=e=>!live||e.step===cur().step;
 if(live)done=new Set(rows().slice(0,idx+1).filter(inStep).map(e=>e.k));

 for(let [from,to,d,label,x,y] of edges){
  let times=rows().map((e,i)=>inStep(e)&&e.k===to&&rows()[i-1]?.k===from?i:0).filter(Boolean);
  if(only&&!times.length)continue;
  if(live && highlight?.origin!=='SDK 通知' && from==='branch' && highlight?.k==='branch' && alternate && highlight.route!==alternate.route){
    label=to===highlight.route?'当前 '+highlight.ids.length:'对照 '+alternate.ids.length;
  }
  let active=times.includes(idx),paint=active?2:times.some(j=>j<=idx)?1:times.length?3:0;
  if(live && highlight?.k===from && highlight.route && highlight.origin!=="SDK 通知"){
    if(highlight.route===to) {paint=2;active=true}
    else if(contrast===to&&!only) paint=4;
  }
  let color=colors[paint];
  s+='<path d="'+d+'" fill="none" stroke="#fafbfd" stroke-width="6"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+(active?3.5:paint?2.4:1.6)+'" '+(paint===0||paint===4?'stroke-dasharray="5 4"':'')+' marker-end="url(#arr'+paint+')"/>';
  if(active)s+='<path class="flow" d="'+d+'" fill="none" stroke="#ffdf9d" stroke-width="2.2"/>';
  if(label){
   let w=label.length*13+11;
   labels+='<g><rect x="'+(x-w/2)+'" y="'+(y-11)+'" width="'+w+'" height="21" rx="5" fill="'+(paint?'#fff':'#f5f7fb')+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="14" font-weight="500" fill="'+(paint===2?'#b45d00':paint===4?'#7651a4':paint?'#087264':'#73849b')+'">'+label+'</text></g>';
  }
 }
 s+=labels;
 for(let [k,[x,y,title,method]] of Object.entries(nodes)){
   let seen=done.has(k),inPath=used.has(k),sel=k===inspect;if(only && (!inPath || (live&&!rows().some(e=>e.k===k&&inStep(e)))))continue;
   if(live && sel && selected()?.method)method=selected().method;
   let stroke=sel?'#ec8b09':seen?'#62a99c':'#c6d0de',tint=sel?'#ffe3b1':seen?'#dbf3ec':'#eaf0f6',fg=sel?'#ae5800':seen?'#077461':'#6b7f97';
   s+='<g tabindex="0" role="button" aria-label="'+title+'" data-node="'+k+'" class="node" transform="translate('+x+' '+y+')" opacity="'+(inPath||sel?1:.8)+'">';
   if(sel)s+='<rect x="-4" y="-4" width="178" height="72" rx="14" fill="#f8a634" opacity=".22"/>';
   s+='<rect y="3" width="170" height="64" rx="10" fill="#15274a" opacity=".05"/><rect class="box" width="170" height="64" rx="10" fill="'+(sel?'#fff6e8':'#fff')+'" stroke="'+stroke+'" stroke-width="'+(sel?2.5:1.4)+'"/>';
   s+='<rect x="10" y="10" width="26" height="26" rx="7" fill="'+tint+'"/><g transform="translate(13 13) scale(.83)" color="'+fg+'"><path d="'+paths[k]+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>';
   s+='<text x="43" y="29" font-size="17" font-weight="600" fill="'+(sel?'#974900':inPath?'#1a2e47':'#61728b')+'">'+title+'</text><text x="13" y="53" font-size="14" font-family="monospace" fill="'+(sel?'#9a5715':'#536984')+'">'+method+'</text>';
   let count=hits(k).length;
   if(live && k==='loop' && sel && highlight?.route==='exit'){
     s+='<text x="153" y="28" fill="#a24904" font-size="12" text-anchor="end">退出</text>';
   }
   else if(count>1)s+='<text x="157" y="28" text-anchor="end" font-size="13" font-weight="600" fill="'+fg+'">×'+count+'</text>';
   s+='</g>';
 }
 $('#diagram').innerHTML=s+'</svg>';transform();
}
function syntax(s){
 const re=/(\/\/.*$|# .*$|'[^']*'|"[^"]*"|\b(?:if|else|async|const|await|return|def|with|for|in|try|catch|private|let|new|throw|true|false|null|this|self|while|finally)\b|\b\d+\b|\b[\w$]+(?=\())/g;
 return s.split(re).map((v,i)=>i%2?'<span class="'+(/^(\/\/|#)/.test(v)?'com':/^["']/.test(v)?'str':/^\d/.test(v)?'num':s.includes(v+'(')&&!['if','for','while','catch','return'].includes(v)?'fn':'k')+'">'+esc(v)+'</span>':esc(v)).join('');
}
function source(){
 let [, , , ,f,lo,hi,x,y,desc]=nodes[inspect],e=selected();
 if(e?.location) [f,lo,hi,x,y]=e.location;
 if(e?.focus) [x,y]=e.focus;
 if(e?.desc) desc=e.desc;
 if(!live && inspect==='model'&&e?.missing){desc='本次缺少 R2 收件记录。能查到请求组装，不能据此确认端点收到第二行。'}
 if(!live && inspect==='model'&&e?.step===2){f=0;lo=118;hi=130;x=121;y=125;if(!e.missing)desc='工具结果被编码进 user 消息里的 tool_result 块。tool_use_id 将它连回原调用。'}
 if(inspect==='branch'&&e?.input.type==='text'){x=y=569}
 let file=sourceFiles[f],p=file.path.split('/'),lines=file.lines;
 $('#file').innerHTML='<b>'+p.at(-1)+'</b>　L'+lo+'–'+hi+' · '+(file.path.endsWith('py')?'Python':'TypeScript');
 $('#repo').textContent=revision.slice(0,8)+' ↗';$('#file').title=file.path;$('#repo').href='https://github.com/deepseek-ai/deepseek-harness/blob/'+revision+'/'+file.path+'#L'+lo+'-L'+hi;
 const raw=Array.from({length:hi-lo+1},(_,i)=>lines[i+lo]||'');
 let pad=Math.min(...raw.filter(v=>v.trim()).map(v=>v.match(/^\s*/)[0].length));
 $('#code').innerHTML=raw.map((v,i)=>'<div class="ln '+(i+lo>=x&&i+lo<=y?'hi':'')+'"><mark>'+(i+lo)+'</mark><span>'+syntax(v.slice(pad))+'</span></div>').join('');
 const code=$('#code'),hl=code.querySelector('.hi');
 code.scrollTop=Math.max(0,hl.getBoundingClientRect().top-code.getBoundingClientRect().top+code.scrollTop-code.clientHeight*.30);
 let jump=edges.filter(v=>v[0]===inspect&&(!only||rows().some((m,i)=>m.k===v[1]&&rows()[i-1]?.k===inspect))).map(v=>'<button data-go="'+v[1]+'">→ '+nodes[v[1]][2]+'</button>').join('');
 if(live){
   let next=rows()[idx+1], after=e&&next?'<button data-index="'+(idx+1)+'">下一处 · '+nodes[next.k][2]+' →</button>':'';
   const topic=config.topic?.(inspect);
   if(topic)after+='<button data-study="'+topic+'">源码研读 ↗</button>';
   let role=e?e.origin:'本步未观测到';
   if(e?.k==='branch' && e.origin!=='SDK 通知'){
     const n=e.ids.length,alternate=match(e);
     desc='toolCalls.length === 0　→　'+(n===0?'true':'false');
     if(alternate && alternate.ids.length!==n)desc+='　/　对照 '+(alternate.ids.length===0?'true':'false');
   }
   $('#context').innerHTML='<b>'+esc(role)+' · 源码对照</b><p>'+esc(desc)+'</p><div class="jump">'+after+'</div>';
   return;
 }
 $('#context').innerHTML='<b>源码条件 · '+(e?'路径推演':'此样例未经过')+'</b><p>'+desc+'</p><div class="jump">'+jump+'</div>';
}
function obj(o){return syntax(JSON.stringify(o,null,2))}
function flatten(o){
 let entries=[];
 for(let [k,v] of Object.entries(o))if(Array.isArray(v)){v.forEach((val,i)=>entries.push([k+'['+i+']',val]))}else entries.push([k,v]);
 return Object.fromEntries(entries);
}
function diffTable(u,v,title){
 let p=flatten(u),q=flatten(v),keys=[...new Set([...Object.keys(p),...Object.keys(q)])];
 let rows=keys.map(k=>{
 let diff=p[k]!==q[k];if(!diff&&hideSame)return '';
 const cell=(x,other)=>x===undefined?(other.receipt==='未采集'?'<del>未知</del>':'<del>无此项</del>'):esc(x);
 return '<tr class="'+(diff?'diff':'')+'"><td>'+esc(k)+'</td><td>'+cell(p[k],p)+'</td><td>'+cell(q[k],q)+'</td></tr>';
 }).join('');
 return '<h4>'+title+'</h4>'+(rows?'<table><thead><tr><th>字段</th><th>'+(live?'当前':a+' · 当前')+'</th><th>'+(live?'对照':b+' · 对照')+'</th></tr></thead><tbody>'+rows+'</tbody></table>':'<small>没有字段差异</small>');
}
function inspector(){
 const e=selected(),list=hits(inspect),other=match(e);
 if(live){
   $('#pos').textContent=e?(e.step?'第 '+e.step+' 步':'初始化'):'本步未观测';
   const picker=list.length>1||(!e&&list.length)?'<select id="visit" aria-label="同一节点的不同访问">'+(!e?'<option disabled selected>其他步骤</option>':'')+list.map(i=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>第 '+rows()[i].visit+' 次 · 步 '+esc(rows()[i].step)+'</option>').join('')+'</select>':'';
   $('#item').innerHTML='<div><strong>'+esc(e?.method||nodes[inspect][3])+'</strong><div class="grow"></div>'+picker+'</div><small>'+esc(e?e.origin+' · '+e.tag:'此处缺少运行证据')+'</small>';
 }else{
 $('#pos').textContent=e?'轮 1 · 步 '+e.step+' · 尝试 '+e.attempt:'未经过';
 $('#item').innerHTML='<div><strong>'+nodes[inspect][3]+'</strong><div class="grow"></div>'+(list.length>1?'<select id="visit" aria-label="选择节点访问">'+list.map(i=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>第 '+rows()[i].visit+' 次 · '+(rows()[i].request_id||'S'+rows()[i].step)+'</option>').join('')+'</select>':'')+'</div><small>'+(e?[e.call_id,e.request_id&&('关联 '+e.request_id),e.missing?'收件缺失':'示意字段 · 无实测耗时'].filter(Boolean).join('　'):'当前路径未包含该节点')+'</small>';
 }
 $$('#modes button').forEach(v=>v.classList.toggle('on',mode===v.dataset.mode));
 let html='';
 if(!e){
   html=live?'<h4>本步没有对应事件</h4>':'<h4>本次没有对应事件</h4>';
   if(live&&list.length)html+='<p>再次点击节点可切换至有记录的步骤。</p>';
   for(let k in scenarios)if((!live||k!==a)&&runs[k].some(z=>z.k===inspect&&(!live||z.step===cur().step)))html+='<button class="tracebtn" data-case="'+k+'">'+(live?'':k+' · ')+esc(scenarios[k])+' ↗</button>';
 }else if(mode==='json'){
   if(live)html='<h4>当前采集记录</h4><pre>'+obj(e.raw)+'</pre>'+(other?'<h4>对照采集记录</h4><pre>'+obj(other.raw)+'</pre>':'');
   else html='<h4>当前记录 · 教学投影</h4><pre>'+obj(e)+'</pre>'+(other?'<h4>对照记录</h4><pre>'+obj(other)+'</pre>':'');
 }else if(mode==='io'||(live&&!b)){
   html='<h4>输入字段</h4><pre>'+obj(e.input)+'</pre><h4>返回字段</h4><pre>'+obj(e.output)+'</pre>';
 }else if(other){
   const count=['input','output'].reduce((n,name)=>{let p=flatten(e[name]),q=flatten(other[name]);return n+[...new Set([...Object.keys(p),...Object.keys(q)])].filter(k=>p[k]!==q[k]).length},0);
   html='<div class="row"><small>'+(e.missing||other.missing?'缺失字段不代表空值':count+' 项字段不同')+'</small><button data-act="hide">'+(hideSame?'显示全部':'只看差异')+'</button></div>';
   html+=diffTable(e.input,other.input,'输入参数')+diffTable(e.output,other.output,'返回字段');
   if(e.missing||other.missing)html+='<p>收件记录不完整。缺失一侧的内容未知。</p>';
 }else{
   if(live)html='<h4>对照组没有对应访问</h4><pre>'+obj({input:e.input,output:e.output})+'</pre>';
   else html='<h4>对照路径没有匹配的访问</h4><p>按节点、步骤和步内尝试对齐。'+b+' 组没有这次访问，不能用其他步骤的值补齐。</p><pre>'+obj({input:e.input,output:e.output})+'</pre>';
 }
 if(live && e){
   const ids=e.call_id?[e.call_id]:e.ids||[];
   if(ids.length){
     const linked=rows().map((z,i)=>({z,i})).filter(({z,i})=>i!==idx && (ids.includes(z.call_id) ||
       (z.ids?.some(id=>ids.includes(id)) && (z.k==='branch'||z.k==='request'))));
     if(linked.length)html+='<h4>沿同一调用追踪</h4>';
     for(const {z,i} of linked)html+='<button class="tracebtn" data-index="'+i+'"><b>'+esc(z.step)+' 步</b>'+nodes[z.k][2]+'<span>'+esc(z.tag)+' ↗</span></button>';
   }
   if(e.call_id && config.inspect)html+='<button class="tracebtn" data-act="inspectCall">查看本次岗位依据 ↗</button>';
 }
 if(!live && e?.call_id){
   html+='<h4>追踪 '+e.call_id+' · 当前路径</h4>';
   rows().forEach((z,i)=>{
     if(!z.call_id)return;
     let desc=z.k==='model'?(z.step===1?'tool_use':z.missing?'收件未采集':'tool_result'):nodes[z.k][3];
     html+='<button class="tracebtn '+(i===idx?'on':'')+'" data-index="'+i+'"><b>'+(i+1).toString().padStart(2,'0')+'</b>'+desc+'<span>'+z.request_id+' ↗</span></button>';
   });
 }
 $('#fields').innerHTML=html;$('#fields').scrollTop=0;
}
// Align the two runs by model step, independently of the observation count.
function overview(){
 if(!live||!b)return;
 const strip=key=>runs[key].map((e,i)=>{
   if(e.k!=='branch')return '';
   const calls=config.traces[key].calls;
   const tool=calls.find(c=>e.ids.includes(c.id))?.tool;
   const label=!e.ids.length?'文本':tool==='web_search'?'搜索':tool==='web_fetch'?'详情':'工具';
   const selected=e.step===cur().step?' chosen':'';
   return '<button data-run="'+key+'" data-point="'+i+'" class="unit'+selected+'" aria-label="'+esc(scenarios[key])+' 第 '+esc(e.step)+' 步 '+label+'">'+label+'</button>';
 }).join('');
 $('#metrics').innerHTML=[a,b].map((k,i)=>'<div class="strip"><small>'+(i?'对照':'当前')+'</small>'+strip(k)+'<span>'+config.traces[k].requests.length+' 次请求 · '+(config.traces[k].report?'已交报告':'无报告')+'</span></div>').join('');
}
function timeline(){
 const all=rows(),n=all.length;
 if(live&&b){overview()}else if(live) {
   const t=config.traces[a];
   $('#metrics').innerHTML='<span><b>'+(Array.isArray(t.steps)?t.steps.length:0)+'</b> 步</span><span><b>'+t.requests.length+'</b> 请求</span><span><b>'+t.calls.length+'</b> 次工具调用</span>';
 } else $('#metrics').innerHTML=['<b>1</b> 轮','<b>'+hits('step').length+'</b> 步','<b>'+hits('request').length+'</b> 主请求','<b>'+hits('read').length+'</b> 次读取'].map(t=>'<span>'+t+'</span>').join('');
 $('#seek').max=n-1;$('#seek').value=idx;$('#time').textContent=(live?'访问 ':'事件 ')+String(idx+1).padStart(2,'0')+' / '+n;
 const lanes=config.lanes || [['执行控制','sdk turn step branch idle retry'],['请求 / 响应','request model'],['工具调用','tools read result']];
 const oldScroll=$('#timeline').scrollLeft;
 $('#timeline').innerHTML=lanes.map(([title,keys])=>{
    let items=all.map((z,i)=>keys.split(' ').includes(z.k)?'<button data-index="'+i+'" class="bar '+(idx===i?'picked':i>idx?'future':'')+'" title="'+(i+1)+' · '+nodes[z.k][2]+' · Step '+esc(z.step)+'">'+esc(z.tag)+'</button>':'').join('');
    return '<div class="lane"><div class="lbl">'+title+'</div><div class="track">'+items+'<div class="hair"></div></div></div>';
 }).join('');
 $$('#timeline .track').forEach(track => {
   if(live)track.parentElement.style.minWidth=(98+n*37)+'px';
   track.style.gridTemplateColumns = 'repeat('+n+',minmax(0,1fr))';
   track.querySelector('.hair').style.left = ((idx+.5)*100/n)+'%';
   track.querySelectorAll('.bar').forEach(bar => {
     bar.style.gridColumn = String(Number(bar.dataset.index)+1);
     bar.style.gridRow = '1';
   });
 });
 if(live){
   const rail=$('#timeline'), marker=rail.querySelector('.picked');
   rail.scrollLeft=oldScroll;
   if(marker){
     const box=marker.getBoundingClientRect(), viewport=rail.getBoundingClientRect();
     if(box.left<viewport.left+90||box.right>viewport.right)rail.scrollLeft+=box.left-viewport.left-viewport.width*.48;
   }
 }
}
function options(){
 if(live&&!b)return;
 for(let [selector,k] of [['#scenario',a],['#compare',b]])$(selector).innerHTML=Object.entries(scenarios).map(([x,t])=>'<option '+(x===k?'selected':'')+' value="'+x+'">'+(live?'':x+' · ')+esc(t)+'</option>').join('');
}
function render(){options();diagram();source();inspector();timeline();$('#switches [data-act=only]').classList.toggle('on',only);$('#switches [data-act=all]').classList.toggle('on',!only);playIcon()}
function playIcon(){$('.play').innerHTML=timer?'<svg viewBox="0 0 16 16"><path fill="white" d="M3 2h4v12H3zM10 2h4v12h-4z"/></svg>':'<svg viewBox="0 0 16 16"><path d="M3 1l12 7-12 7z" fill="white"/></svg>';$('.play').ariaLabel=timer?'暂停':'播放'}
function stop(){clearInterval(timer);timer=null;playIcon()}
function seek(i,manual=true){if(manual)stop();idx=Math.max(0,Math.min(rows().length-1,i));inspect=cur().k;render()}
function play(){if(timer){stop();return}if(idx===rows().length-1||!selected())seek(0);timer=setInterval(()=>{seek(idx+1,false);if(idx===rows().length-1)stop()},1100/(parseFloat($('#speed').value)||1));playIcon()}
function focusNode(k,advance=false){
 stop();const list=hits(k);
 const same=live&&!advance?list.find(i=>rows()[i].step===cur().step):undefined;
 if(live && k!=='startup' && same===undefined && !advance){inspect=k;render();return}
 const next=same??list.find(i=>i>=idx+(advance?1:0));if(list.length){seek(next??list.at(-1))}else{inspect=k;render()}
}
function delta(){
 if(live){
   if(!b)return;
   const i=config.delta(rows(),runs[b]);
   if(i>=0){mode='diff';hideSame=false;only=false;seek(i)}
   else {seek(0);$('#pos').textContent='未发现差异'}
   return;
 }
 let alt=runs[b],i=rows().findIndex((z,i)=>JSON.stringify(z)!==JSON.stringify(alt[i]));mode='diff';seek(i<0?0:i)
}
function pair(x,y){
 a=x;b=y;
 if(live){mode='diff';hideSame=false;delta();return}
 if(a==='R')seek(hits('retry')[0]);else if(a==='D')seek(hits('branch')[0]);else if(a==='G')seek(hits('model').at(-1));else seek(hits('read')[0]);
}
function transform(){$('#diagram').style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';$('[data-act=fit]').textContent=Math.round(zoom*100)+'%'}
function resetZoom(){dx=dy=0;zoom=1;transform()}
function scale(f){zoom=Math.max(.6,Math.min(2.6,zoom*f));transform()}
function expand(key){const target=$('main');target.className=target.className===key?'':key;resetZoom();source()}
function tab(key){$('main').className='';$('main').dataset.tab=key;$$('nav button').forEach(el=>el.classList.toggle('on',el.dataset.tab===key));source()}
const actions={play,delta,inspectCall(){if(selected()?.call_id)config.inspect?.(selected().call_id)},reset(){mode=b?'diff':'io';only=false;hideSame=false;$('#speed').selectedIndex=1;tab('map');resetZoom();live?(b?pair(config.current,config.compare):seek(config.initial)):pair('B','W')},swap(){pair(b,a)},full(){expand('full')},wide(){expand('wide')},only(){only=true;if(!selected())inspect=cur().k;render()},all(){only=false;render()},minus(){scale(1/1.2)},plus(){scale(1.2)},fit:resetZoom,hide(){hideSame=!hideSame;inspector()},help(){stop();$('dialog').showModal()},close(){$('dialog').close()}};
$('#scenario').onchange=e=>pair(e.target.value,e.target.value===b?a:b);
$('#compare').onchange=e=>{let v=e.target.value;if(v===a)pair(b,a);else{b=v;stop();mode='diff';render()}};
$('#seek').oninput=e=>seek(+e.target.value);$('#speed').onchange=()=>{if(timer){stop();play()}};
root.addEventListener('change',e=>{if(e.target.id==='visit')seek(+e.target.value)});
root.addEventListener('click',e=>{
 const t=e.target.closest('[data-node],button');if(!t)return;
 const d=t.dataset;
 if(d.study){
   stop();
   const preset=b&&(selected()?.step===3||(a==="search"&&selected()?.step===4&&inspect==="request"))?"/"+a:"";
   location.hash="source/"+d.study+preset;
   return;
 }
 if(d.node){if(inspect===d.node&&hits(d.node).length>0){let repeat=hits(d.node);seek(repeat[(repeat.indexOf(idx)+1)%repeat.length])}else focusNode(d.node);$('#diagram [data-node="'+d.node+'"]')?.focus({preventScroll:true})}
 if(d.go)focusNode(d.go,true);
 if(d.index!==undefined)seek(+d.index);
 if(d.run){
   if(d.run===b)[a,b]=[b,a];
   mode='diff';hideSame=false;seek(Number(d.point));
 }
 if(d.tab)tab(d.tab);
 if(d.mode){mode=d.mode;inspector()}
 if(d.case){let k=inspect,step=cur().step;pair(d.case,a);if(live)seek(rows().findIndex(e=>e.k===k&&e.step===step));else focusNode(k)}
 if(d.act)actions[d.act]();
});
let drag=null;
const canvas=$('#canvas');
canvas.onpointerdown=e=>{if(e.target.closest('button,[data-node]'))return;drag=[e.clientX-dx,e.clientY-dy];canvas.setPointerCapture(e.pointerId);canvas.classList.add('moving')};
canvas.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];transform()}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;canvas.classList.remove('moving')};
canvas.ondblclick=e=>{if(!e.target.closest('button,[data-node]'))resetZoom()};
root.addEventListener('keydown',e=>{
 if($('dialog').open)return;
 if(e.key==='Escape'){$('main').className='';resetZoom();source();return}
 if(e.target.closest('select,input,button,a'))return;
 if(e.key==='Enter'&&e.target.closest('[data-node]')){e.preventDefault();focusNode(e.target.closest('[data-node]').dataset.node);return}
 if([' ','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();if(e.key===' ')play();else seek(idx+(e.key==='ArrowRight'?1:-1))}
});
tab('map');render();
function locate(point){
 if(!point || !runs[point.group])return false;
 const target=runs[point.group].findIndex(e=>e.step===point.step&&e.k===point.k);
 if(target<0)return false;
 if(point.group===b)[a,b]=[b,a];
 mode='diff';only=false;hideSame=false;tab('map');seek(target);
 return true;
}
return {stop,source,locate,refresh:()=>{source();timeline()}};

};
