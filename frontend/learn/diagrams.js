// Layout is derived from the owners of each source operation.
// Markers belong to a single SVG (the static reader can contain all 20).
function marker(prefix,colors){
  return '<defs>'+colors.map(c=>`<marker id="${prefix}${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--${c})"/></marker>`).join('')+'</defs>';
}
function wire(prefix,d,c,extra=''){
  return `<path class="wire ${extra}" d="${d}" stroke="var(--${c})" marker-end="url(#${prefix}${c})"/>`;
}
function icon(i){
  const paths=[
    'M4 5l7 7-7 7m9 0h7',
    'M19 9a8 8 0 10-1 8M19 3v6h-6M9 12h6m-3-3v6',
    'M3 7l9-4 9 4-9 4-9-4zm0 5l9 4 9-4M3 17l9 4 9-4',
    'M4 6c0-5 16-5 16 0s-16 5-16 0v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
    'M4 5h16v14H4zM8 10h8m-8 4h5'
  ];
  return `<path d="${paths[i]}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
function atlas(){
  const nodes=[
    [20,20,36,'SDK 服务','server',0,'blue'],[1,352,36,'轮次控制','agent-loop',1,'purple'],
    [2,684,36,'工具服务','tools',2,'teal'],[10,352,224,'会话存储','session-store',3,'amber'],
    [4,684,224,'结果消息','tool/result',4,'teal']
  ];
  const links=[
    ['M216 77H348','blue',284,65,'prompt'],
    ['M548 77H680','purple',614,65,'tools.execute'],
    ['M782 118V220','teal',815,174,'append'],
    ['M684 265H552','teal',616,253,'message'],
    ['M419 118V220','purple',348,174,'deriveMessages'],
    ['M481 224V122','amber',536,174,'Message[]']
  ];
  return `<div class="atlas"><div class="paper"><svg viewBox="0 0 900 334" role="group" aria-label="模块依赖和消息流向">${marker('root',['blue','purple','teal','amber'])}
    ${links.map(([d,c,x,y,t])=>wire('root',d,c,t==='Message[]'?'dash':'')+`<text class="linkLabel" x="${x}" y="${y}">${t}</text>`).join('')}
    <g transform="translate(28 215)"><path d="M0 0H34" class="wire" stroke="var(--blue)"/><text x="45" y="5" class="mapKey">调用或写入</text>
    <path d="M0 32H34" class="wire dash" stroke="var(--amber)"/><text x="45" y="37" class="mapKey">返回数据</text></g>
    ${nodes.map(([n,x,y,title,sub,i,c])=>`<a href="#read/${id(n)}" aria-label="${title} · ${sub}"><g transform="translate(${x} ${y})" style="color:var(--${c})"><rect class="node" width="196" height="82" rx="13"/>
    <rect x="13" y="22" width="38" height="38" rx="10" fill="currentColor" opacity=".1"/><g transform="translate(20 29)">${icon(i)}</g>
    <text x="63" y="35" class="mapTitle">${esc(title)}</text><text x="63" y="57" class="mapSub">${sub}</text></g></a>`).join('')}
    </svg></div></div>`;
}
const colors=['blue','purple','teal','amber'];
const kinds={'>':['blue','调用与传递'],'<':['teal','返回'],'?':['amber','判断'],'+':['purple','写入或组装']};
// Switching vocabulary preserves the path, selected line and actor positions.
let useSymbols=false;
function example(n,v){
  const [input,result]=teaching[n-1].examples[v];
  return `<div><b>假设</b>${esc(input)}</div><span aria-hidden="true">→</span><div><b>结果</b>${esc(result)}</div>`;
}
function steps(n,variant){
  const {actors,operations,scenarios}=traces[n-1];
  const owners=actors.map(a=>a.name+'|'+a.symbol);
  const kinds={call:'>',return:'<',check:'?',write:'+'};
  return scenarios[variant].steps.map(action=>{
    const {sender:from,receiver:to,kind,line,symbol:label,explanation:note,file}=operations[action];
    const parts=lessons[n-1].parts;
    const idx=parts.findIndex(p=>file===p.path && line>=p.start&&line<=p.end);
    if(idx<0)throw Error('未找到源码 '+file+' L'+line);
    return {action,from,to,kind:kinds[kind],line,label,note,idx,part:parts[idx],owners};
  });
}
function sequence(n,variant,selected){
  const items=steps(n,variant),lanes=items[0].owners,step=46,H=84+step*items.length,uid='flow'+n+'-';
  const compact=lanes.length>4;
  const x=i=>compact?81+i*585/(lanes.length-1):125+i*520/(lanes.length-1);
  const lifelines=lanes.map((a,i)=>{
    const [title,owner]=a.split('|'),xx=x(i);
    return `<g transform="translate(${xx} 0)" style="color:var(--${colors[i%colors.length]})">
      <path d="M0 60V${H-10}" class="life"/>
      <rect x="${compact?-55:-80}" y="7" width="${compact?110:160}" height="53" rx="9" class="node"/>
      <rect x="${compact?-48:-67}" y="19" rx="3" width="8" height="8" fill="currentColor"/>
      <text y="29" class="actor">${esc(title)}</text>
      <text y="48" class="actorCode" style="font-size:${Math.min(13,223/owner.length)}px">${esc(owner)}</text></g>`;
  }).join('');
  const arrows=items.map(({from,to,kind,label:symbol,action,line},i)=>{
    const label=useSymbols?symbol:action;
    const X=x(from),Y=x(to),dir=X===Y?(X>425?-1:1):Math.sign(Y-X);
    const [color,type]=kinds[kind],self=X===Y;
    const d=self?`M${X} -8h${dir*36}q${dir*7} 0 ${dir*7} 7v5q0 7 ${-dir*7} 7H${X+dir*3}`:`M${X} 10H${Y-dir*3}`;
    const units=useSymbols ? .62*label.length:label.length;
    const size=Math.min(useSymbols?14:15,(self?195:Math.max(166,Math.abs(Y-X)-4))/units);
    const w=Math.ceil(units*size)+12,tx=self?X+dir*(51+w/2):(X+Y)/2;
    const pos=92+i*step;
    return `<g transform="translate(0 ${pos})" data-row="${i}" role="button" tabindex="0" aria-pressed="${i===selected}" aria-label="第 ${i+1} 步 · ${type} ${esc(label)} · 第 ${line} 行" style="color:var(--${color})">
      <rect class="rowBg" x="6" y="-24" width="788" height="45" rx="8"/>
      <text x="26" y="5" class="rowNum">${String(i+1).padStart(2,'0')}</text>
      ${wire(uid,d,color,kind==='<'?'dash':'')}
      <circle cx="${X}" cy="${self?-8:10}" r="3.7" fill="currentColor"/>
      <rect x="${tx-w/2}" y="${self?-12:-17}" width="${w}" height="21" rx="5" class="labelPlate"/>
      <text class="op${useSymbols?'':' action'}" x="${tx}" y="${self?4:-2}" style="font-size:${size}px">${esc(label)}</text>
      <text class="lineno" x="755" y="5">L${line}</text></g>`;
  }).join('');
  return `<div class="scrollGraph"><svg class="seq" viewBox="0 0 800 ${H}" role="group" aria-label="源码关系图，按从上到下的顺序阅读">${marker(uid,colors)}${lifelines}${arrows}</svg></div>`;
}
function detail(n,variant,i){
  const {part,line,note,idx}=steps(n,variant)[i];
  return `<p>${esc(note)}</p><button class="jump" data-source="${idx}" data-line="${line}">${part.path.split('/').pop()} · L${line} ↓</button>
   ${useSymbols?'<pre><code>'+highlight(part.code[line-part.start].trim())+'</code></pre>':''}`;
}
function traceView(n,v=0,i=0){
  const variants=traces[n-1].scenarios.map(s=>s.name);
  return `<section class="trace" data-topic="${n}" data-mode="${v}" data-step="${i}">
    <div class="controls"><div class="switch" role="group" aria-label="源码分支">${variants.map((name,j)=>`<button data-mode-button="${j}" aria-pressed="${j===v}">${esc(name)}</button>`).join('')}</div>
    <div class="readingTools"><div class="switch" role="group" aria-label="箭头标注">
      <button data-symbols="0" aria-pressed="${!useSymbols}">中文逻辑</button><button data-symbols="1" aria-pressed="${useSymbols}">源码名称</button>
    </div><button class="scale" aria-pressed="false">放大</button></div></div>
    <div class="example" aria-live="polite">${example(n,v)}</div>
    <div class="sequence">${sequence(n,v,i)}</div>
    <div class="follow"><div class="stepbar"><div class="keys">${Object.values(kinds).map(([color,label])=>`<span style="--dot:var(--${color})">${label}</span>`).join('')}</div><div class="stepping">
      <button data-go="-1" aria-label="上一步">‹</button><button data-go="play">播放</button><button data-go="1" aria-label="下一步">›</button></div></div>
    <div class="detail" aria-live="polite">${detail(n,v,i)}</div></div></section>`;
}
// Independent diagrams show cardinality and duration, which sequence arrows cannot express.
function inset(n){
  if(![1,2,4,10,13,15,18].includes(n))return '';
  const name={1:'回到同一个调用点',2:'提前返回切断了哪条边？',4:'调用编号与来源位置',10:'派生位置与消息数量',13:'独占项如何截断候选组',15:'期限、下游结束和信号恢复',18:'两个服务，一种远端名称'}[n];
  let s='';
  const box=(x,y,w,t,c='blue')=>`<rect x="${x}" y="${y}" width="${w}" height="36" rx="6" fill="var(--${c})" fill-opacity=".09" stroke="var(--${c})"/><text x="${x+w/2}" y="${y+23}">${t}</text>`;
  const note=(x,y,t)=>`<text x="${x}" y="${y}">${t}</text>`;
  const line=(d,c='teal')=>wire('extra'+n,d,c);
  let caption='';
  if(n===1){
    s=box(16,30,150,'step()')+line('M166 48H268','blue')+note(220,36,'返回')+
      box(271,30,174,'turnEnds','amber')+line('M445 48H551','amber')+
      box(554,30,150,'break','teal')+note(499,34,'可退出')+
      line('M358 66V137H91V69','purple')+note(223,124,'继续 · next-step')+note(527,94,'结束信号成立')+note(527,117,'且队列仍为空');
    caption='沿紫色回线可以再次到达第 357 行。右侧出口需要第 382 行的两个条件同时成立。图中省略取消和异常。';
  }
  if(n===2){
    s=box(12,71,168,'tools.execute')+line('M180 89H275','blue')+
      box(278,71,151,'refusal?','amber')+
      line('M353 71V27H516','purple')+note(465,20,'有')+box(519,9,187,'final-result','purple')+
      line('M353 107V155H516')+note(464,145,'无')+box(519,137,187,'tool.execute','teal');
    caption='准备阶段被拒绝时，第 267 行返回终态结果。下方路径还需通过调度和取消检查，才会到达第 394 行。';
  }
  if(n===4){
    s=box(20,20,161,'block.id = A')+line('M181 38H286')+box(290,20,170,'tool/call · A')+
      line('M375 56V123','purple')+note(420,96,'seq = 7')+line('M100 56V142H286')+
      box(290,124,170,'tool/result · A','teal')+line('M460 142H531')+box(535,124,165,'message · A','teal');
    caption='A 标识哪一次调用。7 是示意的事件位置，用于从结果回查调用记录。';
  }
  if(n===10){
    ['user','assistant ∅','tool/result'].forEach((t,j)=>{let x=156+182*j;s+=box(x,19,158,t)+line('M'+(x+79)+' 55v57',j===1?'amber':'teal')+(j===1?note(x+79,141,'null'):box(x,116,158,j?'tool':'user','teal'))});
    s+=note(74,42,'nodes  × 3')+note(74,140,'derived  × 2');
    caption='三个可见位置中，空内容的助手消息被跳过。游标仍前进三格，避免下次重复处理。';
  }
  if(n===13||n===15){
    const bars=n===13?[['parallel',0,1,'A'],['parallel',0,1,'B'],['exclusive',1,2,'C'],['parallel',3,1,'D']]:[['deadline',0,2,'局部期限'],['next()',0,3,'等待下游'],['finally',3,1,'恢复']];
    for(let i=0;i<5;i++)s+=`<path d="M${150+i*132} 8v168" class="life"/>`;
    bars.forEach(([a,b,c,t],j)=>{s+=note(77,31+j*44,a)+box(150+b*132,8+j*44,c*132-3,t,j===2?'amber':'teal')});
    caption=n===13?'并发上限至少为二时，A 与 B 可以重叠。C 需要独占，D 不能越过 C。横轴只表示先后关系。':'下游没有立即响应取消时，期限先到，等待后结束。finally 在退出前恢复原信号。横轴没有实测时长。';
  }
  if(n===18){
    ['alpha','beta'].forEach((a,j)=>{let y=31+j*77;s+=box(20,y,226,'mcp__'+a+'__T')+line('M246 '+(y+18)+'h73')+box(322,y,146,a,'purple')+line('M468 '+(y+18)+'h70')+box(542,y,155,'name = T','teal')});
    caption='本地用服务名前缀区分两个 T。连接选定之后，两端收到的都是各自声明的原名。';
  }
  return `<h2>${name}</h2><div class="paper inset"><svg viewBox="0 0 720 186" role="img" aria-label="${caption}">${marker('extra'+n,colors)}${s}</svg></div><p>${caption}</p>`;
}

// The first diagram teaches the decision, the sequence view traces implementation.
function chapterPicture(n){
  if([13,15,18].includes(n))return inset(n);
  if(n===1)return loopMap();
  if([2,4,5,7,8,9,10,11,12,16,17,19,20].includes(n))return lessonDiagram(n);
  return overview(n);
}
function overview(n){
  const {title,labels}=traces[n-1].overview;
  const line=(path,color)=>wire('why'+n,path,color);
  const box=(x,y,width,t,c)=>`<g transform="translate(${x} ${y})" style="color:var(--${c})"><rect class="node" width="${width}" height="46" rx="9"/><text x="${width/2}" y="29">${esc(t)}</text></g>`;
  const paths=n===1?labels.slice(0,3).map((label,j)=>{
    const top=24+63*j,c=['blue','teal','purple'][j];
    return box(24,top,226,label,c)+line('M250 '+(top+23)+'H365',c)+box(370,top,204,labels[3+j],c)+
      `<text x="665" y="${top+29}" class="legend">${['单次回答','固定流程','智能体循环'][j]}</text>`;
  }).join(''):
    box(18,87,160,labels[0],'blue')+line('M178 110H219','blue')+
    box(223,87,164,labels[1],'purple')+
    line('M387 110H410V53H433','teal')+line('M387 110H410V167H433','amber')+
    box(437,30,139,labels[2],'teal')+box(437,144,139,labels[4],'amber')+
    line('M576 53H605','teal')+line('M576 167H605','amber')+
    box(609,30,145,labels[3],'teal')+box(609,144,145,labels[5],'amber');
  return `<div class="concept paper"><h3>${esc(title)}</h3><svg role="img" aria-label="${esc(labels.join('，'))}" viewBox="0 0 774 220">${marker('why'+n,colors)}${paths}</svg></div>`;
}
function loopMap(){
  const line=(path,color)=>wire('cycle',path,color);
  const node=(x,y,t,c)=>`<g transform="translate(${x} ${y})" style="color:var(--${c})"><rect width="155" height="49" rx="10" class="node"/><text x="77" y="30">${t}</text></g>`;
  return `<div class="paper concept"><svg role="img" aria-label="模型提出工具请求，框架检查并执行，写入「第 3 版」。若本步没有结束要求，下一步带回结果。可结束时仍需检查队列。" viewBox="0 0 774 245">${marker('cycle',colors)}
  ${node(29,36,'框架组装消息','blue')}${node(302,36,'模型回复','purple')}${node(586,36,'检查后查询版本','teal')}
  ${node(586,157,'写入「第 3 版」','teal')}${node(302,157,'外层检查队列','amber')}
  ${line('M184 60H298','blue')}${line('M457 60H582','purple')}${line('M663 85V153','teal')}
  ${line('M379 85V153','amber')}${line('M663 206V227H106V89','teal')}
  <text x="241" y="48">请求</text><text x="520" y="48">有工具指令</text><text x="453" y="120">纯文本完成</text>
  <text x="199" y="210">继续时带上「第 3 版」</text>
  </svg></div>`;
}

function lessonDiagram(n){
  const {kind,title,labels:t}=traces[n-1].overview,uid='picture'+n;
  const line=(d,c='blue')=>wire(uid,d,c);
  const box=(x,y,w,label,c='blue')=>`<g transform="translate(${x} ${y})" style="color:var(--${c})"><rect width="${w}" height="43" rx="8" class="node"/><text x="${w/2}" y="27">${esc(label)}</text></g>`;
  const note=(x,y,s)=>`<text class="legend" x="${x}" y="${y}">${esc(s)}</text>`;
  let body='',height=190;
  if(kind==='stages'){
    height=145;
    for(let j=0;j<4;j++){
      const x=9+194*j;
      body+=note(x+84,32,t[j*2])+box(x,58,166,t[j*2+1],colors[j]);
      if(j<3)body+=line(`M${x+166} 80h24`,colors[j]);
    }
  }else if(kind==='split'){
    body+=box(9,73,144,t[0]);
    for(let j=0;j<2;j++){
      const y=18+111*j,c=j?'purple':'teal';
      body+=line(`M153 95H174V${y+22}H200`,c);
      for(let k=0;k<3;k++){
        const x=204+k*193;
        body+=box(x,y,167,t[1+j+2*k],c);
        if(k<2)body+=line(`M${x+167} ${y+22}h22`,c);
      }
    }
  }else if(kind==='projection'){
    for(let j=0;j<3;j++){
      const x=30+j*254,c=j===(n===10?1:2)?'amber':'teal';
      body+=box(x,17,202,t[j])+line(`M${x+101} 60v62`,c)+box(x,126,202,t[3+j],c);
    }
  }else if(kind==='slots'){
    height=240;
    for(let j=0;j<4;j++){
      const x=10+193*j;
      body+=note(x+83,28,t[j])+box(x,52,166,t[4+2*j],j===1?'amber':'blue')+box(x,144,166,t[5+2*j],'teal');
      if(j<3)body+=line(`M${x+166} 74h23`)+line(`M${x+166} 166h23`,'teal');
    }
    body+=note(385,222,'乙先有值，但提交游标仍停在甲。');
  }
  return `<div class="paper concept"><h3>${esc(title)}</h3><svg role="img" aria-label="${esc(t.join('，'))}" viewBox="0 0 774 ${height}">${marker(uid,colors)}${body}</svg></div>`;
}
