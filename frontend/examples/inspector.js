'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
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
const revision='9e7a0955611d0ce6ad198b8b750cbb90ee1d120b';
const sourceFiles=[
 {
  "path": "packages/llm/llm-deepseek/src/serialize.ts",
  "lines": {
   "118": "    const content: WireBlock[] = message.role === 'assistant'",
   "119": "      ? assistant(message, options.model, onReplayDegrade)",
   "120": "      : message.role === 'tool'",
   "121": "        ? [{ type: 'tool_result', tool_use_id: message.toolCallId, content: input(message.content), ...message.isError === undefined ? {} : { is_error: message.isError } }]",
   "122": "        : message.content.flatMap((block): WireBlock[] => input([block]))",
   "123": "    if ((message.role === 'user' || message.role === 'assistant') && content.length === 0) continue",
   "124": "    if (message.role === 'assistant') flushSystemUpdates()",
   "125": "    const wireRole = message.role === 'tool' ? 'user' : message.role",
   "126": "    const previous = messages.at(-1)",
   "127": "    if (previous?.role === wireRole) previous.content.push(...content)",
   "128": "    else messages.push({ role: wireRole, content })",
   "129": "  }",
   "130": "  flushSystemUpdates()"
  }
 },
 {
  "path": "packages/core/agent-loop/src/agent.ts",
  "lines": {
   "271": "  private async kick(): Promise<void> {",
   "272": "    try {",
   "273": "      while (await this.turn()) {}",
   "274": "    } catch (_error) {",
   "275": "      // Reported failures and cancellation are contained at the driver boundary.",
   "276": "    } finally {",
   "277": "      /* v8 ignore next -- kick owns a running phase until this driver boundary */",
   "278": "      if (this.phase.kind === 'running') {",
   "279": "        const { turn, wakeRequested } = this.phase",
   "280": "        this.setPhase({ kind: 'idle', lastTurn: turn })",
   "281": "        if (wakeRequested && this.inbox.hasPending) this.wakeDriver()",
   "282": "      }",
   "332": "      while (true) {",
   "333": "        signal.throwIfAborted()",
   "334": "        const step = phase.step + 1",
   "335": "        const decision = await this.preStep(target, { turn, step })",
   "336": "        if (decision.kind === 'reject') {",
   "337": "          turnEnds = { kind: 'blocked' }",
   "338": "          return false",
   "339": "        }",
   "340": "        if (turnEnds && decision.messages.length === 0) break",
   "341": "        // A removed waking message or an enter decision rewritten to empty",
   "342": "        // still owns the initial turn boundary, but it spends no model call.",
   "343": "        if (phase.step === 0 && decision.messages.length === 0) {",
   "344": "          turnEnds = { kind: 'completed' }",
   "345": "          return false",
   "346": "        }",
   "347": "        signal.throwIfAborted()",
   "348": "        this.session.append('step/start', { turn, step })",
   "349": "        phase.step = step",
   "350": "        const toolRecovery = new ToolCallRecovery()",
   "407": "    } finally {",
   "408": "      try {",
   "409": "        // oxlint-disable-next-line typescript/no-non-null-assertion -- every exit assigns a turn ending",
   "410": "        this.session.append('turn/end', { turn, reason: turnEnds! })",
   "411": "      } catch (error: unknown) {",
   "412": "        this.throwError(error)",
   "413": "      }",
   "414": "    }",
   "415": "    if (!this.inbox.hasPending) return false",
   "416": "    phase.abort = new AbortController()",
   "417": "    // A fresh controller makes a latch set on the old one stale: the live driver claims the queue itself.",
   "418": "    phase.wakeRequested = false",
   "419": "    phase.step = 0",
   "420": "    return true",
   "421": "  }",
   "566": "        if (finish.kind === 'max-tokens') return { kind: 'max-tokens' }",
   "567": "",
   "568": "        const toolCalls = message.content.filter(block => block.type === 'tool-call')",
   "569": "        if (toolCalls.length === 0) return { kind: 'completed' }",
   "570": "        const maxParallelToolCalls = this.loopCtx.agentLoop.config.maxParallelToolCalls.get()",
   "571": "        try {",
   "572": "          const result = await this.loopCtx.tools.execute({",
   "573": "            calls: toolCalls, signal, agent: this, log: { turn, step },",
   "574": "            maxParallelToolCalls, toolStep: decision.toolStep,",
   "575": "          })",
   "576": "          for (const context of result.additionalContexts) {",
   "577": "            this.inbox.splice('next-step', this.inbox.nextStep.length, 0, [context])",
   "578": "          }",
   "579": "          return result.concluded ? { kind: 'completed' } : null",
   "709": "    deepFreeze(header)",
   "710": "    const boundaryMessages = session.deriveMessages()",
   "711": "    for (const message of boundaryMessages) {",
   "712": "      if (this.frozenMessages.has(message)) continue",
   "713": "      deepFreeze(message)",
   "714": "      this.frozenMessages.add(message)",
   "715": "    }",
   "716": "    Object.freeze(boundaryMessages)",
   "717": "    const request = markAgentLoopRequest(Object.freeze({",
   "718": "      ...header.config,",
   "719": "      messages: boundaryMessages,",
   "720": "      toolHistory: session.toolHistory(),",
   "721": "      ...header.tools !== undefined ? { tools: header.tools } : {},",
   "722": "      sessionId: this.session.id,",
   "723": "      signal,",
   "724": "    }))",
   "725": "    return request"
  }
 },
 {
  "path": "python/sdk/src/deepseek_harness/api.py",
  "lines": {
   "242": "        self.harness.start()",
   "243": "        with self.harness.client.subscribe_session_notifications(self.id) as subscription:",
   "244": "            response = self.harness.client._query(self.id, input, time_zone)",
   "245": "            if isinstance(response, CommandExecution):",
   "246": "                activity = _RunActivity(self.id, \"command\", response.command_id)",
   "247": "                while True:",
   "248": "                    notification = subscription.next()",
   "249": "                    payload = notification.payload"
  }
 },
 {
  "path": "packages/core/tools/src/batch.ts",
  "lines": {
   "247": "  commit(block: ToolCallBlock, result: ToolExecutionResult, callSeq: SessionSeq | undefined): void {",
   "248": "    if (this.input.log !== undefined) {",
   "249": "      const { agent, log: { turn, step } } = this.input",
   "250": "      // oxlint-disable-next-line typescript/no-non-null-assertion -- ToolBatchInput requires agent whenever log is provided",
   "251": "      agent!.session.append('tool/result', {",
   "252": "        turn, step,",
   "253": "        message: createToolResultMessage({ callId: block.id, content: result.content, isError: result.isError }),",
   "254": "        ...result.error?.info ? { error: result.error.info } : {},",
   "255": "        ...result.meta !== undefined ? { meta: result.meta } : {},",
   "256": "      }, {",
   "257": "        surfaceOp: 'append',",
   "258": "        // oxlint-disable-next-line typescript/no-non-null-assertion -- start records a call seq whenever this batch logs results",
   "259": "        sourceEventSeqs: [callSeq!],",
   "260": "      })",
   "261": "    }"
  }
 },
 {
  "path": "packages/core/agent-loop/src/inbox.ts",
  "lines": {}
 },
 {
  "path": "packages/llm/llm-deepseek/src/adapter.ts",
  "lines": {
   "148": "            ? [MESSAGES_TOOL_CHANGES_BETA]",
   "149": "            : [],",
   "150": "        ]",
   "151": "        const response = await fetch(messagesURL, {",
   "152": "          method: 'POST', signal: live, body: extensions.payload, redirect: 'error',",
   "153": "          headers: {",
   "154": "            ...attributionHeaders(),",
   "155": "            'content-type': 'application/json', 'accept': 'text/event-stream',",
   "156": "            'anthropic-version': '2023-06-01',",
   "157": "            ...betas.length === 0 ? {} : { 'anthropic-beta': betas.join(',') },",
   "158": "            'x-deepseek-harness-user-id': this.dependencies.resolveUserId(),",
   "159": "            ...options.sessionId === undefined ? {} : { 'x-deepseek-harness-session-id': String(options.sessionId) },",
   "160": "            ...this.dependencies.resolveHeaders?.(requestIdentity),",
   "161": "            ...auth.headers,",
   "162": "            ...requestIdentity.purpose === 'compaction' ? { 'x-deepseek-harness-compact': '1' } : {},",
   "163": "          },",
   "164": "        })",
   "165": "        if (!response.ok) {",
   "166": "          const text = await response.text()",
   "167": "          let raw: unknown"
  }
 },
 {
  "path": "packages/fs/tool-fs/src/read.ts",
  "lines": {
   "161": "    async execute(args, exec) {",
   "162": "      const input = parseReadArgs(args, caps.limit)",
   "163": "      const files = await selection.files(exec)",
   "164": "      const { target, info, chunks } = await loadReadChunks(ctx, files, exec, input.filePath, caps.streamMinSize)",
   "165": "      const window = await buildWindow(",
   "166": "        chunks,",
   "167": "        { offset: input.offset, limit: input.limit, maxLineLength: caps.maxLineLength, maxBytes: caps.maxBytes },",
   "168": "        target.displayPath,",
   "169": "      )",
   "170": "",
   "171": "      const outcome = {",
   "172": "        path: files.fs.processPath(target),",
   "173": "        offset: input.offset,",
   "174": "        lines: window.lines,",
   "175": "        totalLines: window.totalLines,",
   "176": "      }",
   "177": "      // Record the present observation (a no-op when no policy plugin listens). The",
   "178": "      // read already succeeded; an fs/observed listener is contractually a",
   "179": "      // synchronous, side-effect-only recorder.",
   "180": "      ctx.emit('fs/observed', target, { kind: 'present', version: info.version }, exec)",
   "181": "      return outcome"
  }
 },
 {
  "path": "packages/llm/llm-retry/src/index.ts",
  "lines": {
   "182": "        delayMs,",
   "183": "        failure,",
   "184": "      }",
   "185": "    agent.session.append('llm/retry', eventData)",
   "186": "    if (!await cancellableDelay(delayMs, fusedSignal)) return",
   "187": "    agent.session.append('llm/retry-started', { retryId, turn, step, retry })",
   "188": "    return { kind: 'retry' }",
   "189": "  }"
  }
 },
 {
  "path": "packages/sdk/server/src/server.ts",
  "lines": {}
 }
];
const nodes={
 sdk:[22,43,'Python SDK','Session.run',2,242,249,243,244,'先订阅会话通知，再向 dsh 提交一次输入。'],
 turn:[240,43,'轮次控制','kick → turn',1,271,282,273,273,'kick 在当前轮返回 true 时继续开启下一轮。一次输入可以跨多个步骤。'],
 step:[458,43,'进入步骤','preStep / step',1,332,350,335,338,'准备检查通过才进入步骤。重试沿用原步骤，重新取材会进入下一步。'],
 request:[458,177,'请求组装','buildRequest',1,709,725,717,721,'从当前可见消息组装请求。组装完成还不能证明对端收到。'],
 model:[458,325,'模型端点','POST /messages',5,148,167,151,153,'查看端点收到的消息块及返回类型，工具定义和真正的调用分开记录。'],
 branch:[240,177,'响应分支','toolCalls.length',1,566,579,568,569,'普通文本且没有工具调用时返回 completed。工具批次未要求结束时返回 null。'],
 idle:[22,177,'结束本轮','turn/end → idle',1,407,421,415,415,'本例没有待处理消息，驱动回到空闲。完成状态不能说明答案是否有依据。'],
 retry:[22,325,'请求重试','llm/retry',7,182,189,185,188,'等待完成并返回 retry 才允许重发。步骤号保持不变，网络请求号递增。'],
 tools:[240,325,'工具分派','tools.execute',1,567,579,572,575,'工具分派前会检查定义与参数。调用登记不能证明文件已经读到。'],
 read:[22,471,'文件读取','read.execute',6,161,181,165,169,'offset 从 1 开始。limit 控制读取窗口，totalLines 仍是文件总行数。'],
 result:[240,471,'结果回写','tool/result',3,247,261,251,254,'按调用编号把结果写回会话。要确认模型端点收到哪几行，还需追到下一份请求。']
};
const edges=[
 ['sdk','turn','M192 75 H240'],
 ['turn','step','M410 75 H458'],
 ['step','request','M543 107 V177'],
 ['request','model','M543 241 V325','发送',569,282],
 ['model','branch','M458 366 H433 Q424 366 424 357 V218 Q424 209 416 209 H410'],
 ['branch','idle','M240 209 H192','文本',215,192],
 ['branch','tools','M325 241 V325','有工具调用',325,267],
 ['model','retry','M458 343 H445 Q436 343 436 334 V310 Q436 302 427 302 H116 Q107 302 107 311 V325','503',158,302],
 ['retry','request','M22 357 H15 Q6 357 6 348 V146 Q6 137 15 137 H493 Q502 137 502 146 V177','同一步再试',212,137],
 ['tools','read','M325 389 V423 Q325 432 316 432 H116 Q107 432 107 441 V471','调用 read',183,432],
 ['read','result','M192 503 H240'],
 ['result','step','M410 503 H639 Q650 503 650 492 V86 Q650 75 639 75 H628','下一步 ↺',535,503]
];
const scenarios={B:'读取两行',W:'仅读一行',R:'503 后重试',D:'直接回答',G:'缺失收件记录'};
const sample=['可免费创建','只有带水印 PDF 可免费导出'];
function project(key){
 const rows=[],limit=key==='W'?1:2,lines=sample.slice(0,limit),prompt='无水印 PDF 能免费导出吗？',args={file_path:'help.txt',offset:1,limit};
 let step=1,attempt=1,r=0;
 const add=(k,tag,input,output,extra={})=>{
   const visit=rows.filter(x=>x.k===k).length+1;
   rows.push({k,tag,visit,turn:1,step,attempt,request_id:r&&k!=='step'?'R'+r:null,input,output,...extra});
 };
 add('sdk','run',{input:prompt},{session:'S1',submitted:1});
 add('turn','turn 1',{pending:1},{turn:1});
 function next(){
   add('step','step '+step,{turn:1,step},{decision:'enter'});
 }
 function send(what){
   r++;
   const injected=step>1, missing=injected&&key==='G';
   const block=injected?{role:'user',type:'tool_result',tool_use_id:'C1',is_error:false,content:lines}:{role:'user',text:prompt};
   const outbound={request_id:'R'+r,tools:['read'],...block};
   add('request','组装',{step,attempt,messages:injected?3:1},outbound,{call_id:injected?'C1':null});
   let output=what==='retry'?{status:503,error:'SERVER'}:what==='read'?{status:200,type:'tool_use',id:'C1',name:'read',...args}:{status:200,type:'text',answer:injected?(limit===2?'不能。免费导出仅限带水印 PDF。':'只读到创建条件，缺少导出依据。'):'无法确认。'};
   add('model','R'+r+(what==='retry'?' · 503':''),missing?{receipt:'未采集'}:outbound,output,{call_id:what==='read'||injected?'C1':null,missing});
 }
 next();
 if(key==='R'){send('retry');add('retry','重试',{status:503,attempt},{action:'retry',nextAttempt:2,step:1});attempt=2}
 if(key!=='D'){
   send('read');add('branch','工具',{type:'tool_use',toolCalls:1},{route:'tools.execute',name:'read'},{call_id:'C1'});
   add('tools','分派',{callId:'C1',name:'read',...args},{dispatched:true},{call_id:'C1'});
   add('read','read',args,{path:'help.txt',offset:1,totalLines:2,lines},{call_id:'C1'});
   add('result','回写',{callId:'C1',lines},{toolCallId:'C1',isError:false,content:lines},{call_id:'C1'});
   step=2;attempt=1;next();
 }
 send('text');add('branch','文本',{type:'text',toolCalls:0},{kind:'completed'});add('idle','idle',{pending:0},{turnEnd:'completed',session:'idle'});
 return rows;
}
const runs=Object.fromEntries(Object.keys(scenarios).map(k=>[k,project(k)]));
let a='B',b='W',idx=7,inspect='read',mode='diff',only=false,zoom=1,dx=0,dy=0,timer=null,hideSame=false;
const rows=()=>runs[a],cur=()=>rows()[idx],selected=()=>cur().k===inspect?cur():null;
function match(e){
 if(!e)return null;
 return runs[b].find(z=>z.k===e.k&&z.step===e.step&&z.attempt===e.attempt)||null;
}
const hits=k=>rows().map((e,i)=>e.k===k?i:-1).filter(i=>i>=0);
function diagram(){
 let used=new Set(rows().map(e=>e.k)),done=new Set(rows().slice(0,idx+1).map(e=>e.k));
 let s='<svg viewBox="0 0 665 566" xmlns="http://www.w3.org/2000/svg" aria-label="Agent Loop 调用与数据流"><defs>';
 const colors=['#b6c1d1','#108779','#db7400','#7996ad'];
 colors.forEach((c,i)=>s+='<marker id="arr'+i+'" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+c+'"/></marker>');
 s+='</defs>';
 for(let [x,y,w,h,label,c] of [[14,10,622,109,'01    SDK   /   AGENT LOOP','#e9eef8'],[14,148,622,257,'02    MODEL   /   CONTROL FLOW','#edf1f6'],[14,441,406,105,'03    TOOL EXECUTION','#e3f2ee']]){
 s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="15" fill="'+c+'" fill-opacity=".68" stroke="#cdd7e3" stroke-dasharray="4 4"/><text x="'+(y===441?x+230:x+12)+'" y="'+(y+21)+'" fill="#576e89" font-family="monospace" font-weight="bold" font-size="13">'+label+'</text>';
 }
 let labels='';
 for(let [from,to,d,label,x,y] of edges){
  let times=rows().map((e,i)=>e.k===to&&rows()[i-1]?.k===from?i:0).filter(Boolean);
  if(only&&!times.length)continue;
  let active=times.includes(idx),paint=active?2:times.some(j=>j<=idx)?1:times.length?3:0;
  let color=colors[paint];
  s+='<path d="'+d+'" fill="none" stroke="#fafbfd" stroke-width="6"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+(active?3.5:paint?2.4:1.6)+'" '+(paint===0?'stroke-dasharray="5 4"':'')+' marker-end="url(#arr'+paint+')"/>';
  if(active)s+='<path class="flow" d="'+d+'" fill="none" stroke="#ffdf9d" stroke-width="2.2"/>';
  if(label){
   let w=label.length*13+11;
   labels+='<g><rect x="'+(x-w/2)+'" y="'+(y-11)+'" width="'+w+'" height="21" rx="5" fill="'+(paint?'#fff':'#f5f7fb')+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="14" font-weight="500" fill="'+(paint===2?'#b45d00':paint?'#087264':'#73849b')+'">'+label+'</text></g>';
  }
 }
 s+=labels;
 for(let [k,[x,y,title,method]] of Object.entries(nodes)){
   let seen=done.has(k),inPath=used.has(k),sel=k===inspect;if(!inPath&&only)continue;
   let stroke=sel?'#ec8b09':seen?'#62a99c':'#c6d0de',tint=sel?'#ffe3b1':seen?'#dbf3ec':'#eaf0f6',fg=sel?'#ae5800':seen?'#077461':'#6b7f97';
   s+='<g tabindex="0" role="button" aria-label="'+title+'" data-node="'+k+'" class="node" transform="translate('+x+' '+y+')" opacity="'+(inPath||sel?1:.8)+'">';
   if(sel)s+='<rect x="-4" y="-4" width="178" height="72" rx="14" fill="#f8a634" opacity=".22"/>';
   s+='<rect y="3" width="170" height="64" rx="10" fill="#15274a" opacity=".05"/><rect class="box" width="170" height="64" rx="10" fill="'+(sel?'#fff6e8':'#fff')+'" stroke="'+stroke+'" stroke-width="'+(sel?2.5:1.4)+'"/>';
   s+='<rect x="10" y="10" width="26" height="26" rx="7" fill="'+tint+'"/><g transform="translate(13 13) scale(.83)" color="'+fg+'"><path d="'+paths[k]+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>';
   s+='<text x="43" y="29" font-size="17" font-weight="600" fill="'+(sel?'#974900':inPath?'#1a2e47':'#61728b')+'">'+title+'</text><text x="13" y="53" font-size="14" font-family="monospace" fill="'+(sel?'#9a5715':'#536984')+'">'+method+'</text>';
   let count=hits(k).length;
   if(count>1)s+='<text x="157" y="28" text-anchor="end" font-size="13" font-weight="600" fill="'+fg+'">×'+count+'</text>';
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
 if(inspect==='model'&&e?.missing){desc='本次缺少 R2 收件记录。能查到请求组装，不能据此确认端点收到第二行。'}
 if(inspect==='model'&&e?.step===2){f=0;lo=118;hi=130;x=121;y=125;if(!e.missing)desc='工具结果被编码进 user 消息里的 tool_result 块。tool_use_id 将它连回原调用。'}
 if(inspect==='branch'&&e?.input.type==='text'){x=y=569}
 let file=sourceFiles[f],p=file.path.split('/'),lines=file.lines;
 $('#file').innerHTML='<b>'+p.at(-1)+'</b>　L'+lo+'–'+hi+' · '+(file.path.endsWith('py')?'Python':'TypeScript');
 $('#file').title=file.path;$('#repo').href='https://github.com/deepseek-ai/deepseek-harness/blob/'+revision+'/'+file.path+'#L'+lo+'-L'+hi;
 const raw=Array.from({length:hi-lo+1},(_,i)=>lines[i+lo]||'');
 let pad=Math.min(...raw.filter(v=>v.trim()).map(v=>v.match(/^\s*/)[0].length));
 $('#code').innerHTML=raw.map((v,i)=>'<div class="ln '+(i+lo>=x&&i+lo<=y?'hi':'')+'"><mark>'+(i+lo)+'</mark><span>'+syntax(v.slice(pad))+'</span></div>').join('');
 const code=$('#code'),hl=code.querySelector('.hi');
 code.scrollTop=Math.max(0,hl.getBoundingClientRect().top-code.getBoundingClientRect().top+code.scrollTop-code.clientHeight*.30);
 let jump=edges.filter(v=>v[0]===inspect&&(!only||rows().some((m,i)=>m.k===v[1]&&rows()[i-1]?.k===inspect))).map(v=>'<button data-go="'+v[1]+'">→ '+nodes[v[1]][2]+'</button>').join('');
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
 return '<h4>'+title+'</h4>'+(rows?'<table><thead><tr><th>字段</th><th>'+a+' · 当前</th><th>'+b+' · 对照</th></tr></thead><tbody>'+rows+'</tbody></table>':'<small>没有字段差异</small>');
}
function inspector(){
 const e=selected(),list=hits(inspect),other=match(e);
 $('#pos').textContent=e?'轮 1 · 步 '+e.step+' · 尝试 '+e.attempt:'未经过';
 $('#item').innerHTML='<div><strong>'+nodes[inspect][3]+'</strong><div class="grow"></div>'+(list.length>1?'<select id="visit" aria-label="选择节点访问">'+list.map(i=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>第 '+rows()[i].visit+' 次 · '+(rows()[i].request_id||'S'+rows()[i].step)+'</option>').join('')+'</select>':'')+'</div><small>'+(e?[e.call_id,e.request_id&&('关联 '+e.request_id),e.missing?'收件缺失':'示意字段 · 无实测耗时'].filter(Boolean).join('　'):'当前路径未包含该节点')+'</small>';
 $$('#modes button').forEach(v=>v.classList.toggle('on',mode===v.dataset.mode));
 let html='';
 if(!e){
   html='<h4>未经过该分支</h4><p>没有对应参数或返回值。选择一条包含此节点的路径查看。</p>';
   for(let k in scenarios)if(runs[k].some(z=>z.k===inspect))html+='<button class="tracebtn" data-case="'+k+'">'+k+' · '+scenarios[k]+' ↗</button>';
 }else if(mode==='json'){
   html='<h4>当前记录 · 教学投影</h4><pre>'+obj(e)+'</pre>'+(other?'<h4>对照记录</h4><pre>'+obj(other)+'</pre>':'');
 }else if(mode==='io'){
   html='<h4>输入字段</h4><pre>'+obj(e.input)+'</pre><h4>返回字段</h4><pre>'+obj(e.output)+'</pre>';
 }else if(other){
   const count=['input','output'].reduce((n,name)=>{let p=flatten(e[name]),q=flatten(other[name]);return n+[...new Set([...Object.keys(p),...Object.keys(q)])].filter(k=>p[k]!==q[k]).length},0);
   html='<div class="row"><small>'+(e.missing||other.missing?'缺失字段不代表空值':count+' 项字段不同')+'</small><button data-act="hide">'+(hideSame?'显示全部':'只看差异')+'</button></div>';
   html+=diffTable(e.input,other.input,'输入参数')+diffTable(e.output,other.output,'返回字段');
   if(e.missing||other.missing)html+='<p>收件记录不完整。缺失一侧的内容未知。</p>';
 }else{
   html='<h4>对照路径没有匹配的访问</h4><p>按节点、步骤和步内尝试对齐。'+b+' 组没有这次访问，不能用其他步骤的值补齐。</p><pre>'+obj({input:e.input,output:e.output})+'</pre>';
 }
 if(e?.call_id){
   html+='<h4>追踪 '+e.call_id+' · 当前路径</h4>';
   rows().forEach((z,i)=>{
     if(!z.call_id)return;
     let desc=z.k==='model'?(z.step===1?'tool_use':z.missing?'收件未采集':'tool_result'):nodes[z.k][3];
     html+='<button class="tracebtn '+(i===idx?'on':'')+'" data-index="'+i+'"><b>'+(i+1).toString().padStart(2,'0')+'</b>'+desc+'<span>'+z.request_id+' ↗</span></button>';
   });
 }
 $('#fields').innerHTML=html;$('#fields').scrollTop=0;
}
function timeline(){
 const all=rows(),n=all.length;
 $('#metrics').innerHTML=['<b>1</b> 轮','<b>'+hits('step').length+'</b> 步','<b>'+hits('request').length+'</b> 主请求','<b>'+hits('read').length+'</b> 次读取'].map(t=>'<span>'+t+'</span>').join('');
 $('#seek').max=n-1;$('#seek').value=idx;$('#time').textContent='事件 '+String(idx+1).padStart(2,'0')+' / '+n;
 $('#timeline').innerHTML=[['执行控制','sdk turn step branch idle retry'],['请求 / 响应','request model'],['工具调用','tools read result']].map(([title,keys])=>{
    let items=all.map((z,i)=>keys.split(' ').includes(z.k)?'<button data-index="'+i+'" class="bar '+(idx===i?'picked':i>idx?'future':'')+'" title="'+(i+1)+' · '+nodes[z.k][2]+' · Step '+z.step+'">'+z.tag+'</button>':'').join('');
    return '<div class="lane"><div class="lbl">'+title+'</div><div class="track">'+items+'<div class="hair"></div></div></div>';
 }).join('');
 $$('#timeline .track').forEach(track => {
   track.style.gridTemplateColumns = 'repeat('+n+',minmax(0,1fr))';
   track.querySelector('.hair').style.left = ((idx+.5)*100/n)+'%';
   track.querySelectorAll('.bar').forEach(bar => {
     bar.style.gridColumn = String(Number(bar.dataset.index)+1);
     bar.style.gridRow = '1';
   });
 });
}
function options(){
 for(let [selector,k] of [['#scenario',a],['#compare',b]])$(selector).innerHTML=Object.entries(scenarios).map(([x,t])=>'<option '+(x===k?'selected':'')+' value="'+x+'">'+x+' · '+t+'</option>').join('');
}
function render(){options();diagram();source();inspector();timeline();$('#switches [data-act=only]').classList.toggle('on',only);$('#switches [data-act=all]').classList.toggle('on',!only);playIcon()}
function playIcon(){$('.play').innerHTML=timer?'<svg viewBox="0 0 16 16"><path fill="white" d="M3 2h4v12H3zM10 2h4v12h-4z"/></svg>':'<svg viewBox="0 0 16 16"><path d="M3 1l12 7-12 7z" fill="white"/></svg>';$('.play').ariaLabel=timer?'暂停':'播放'}
function stop(){clearInterval(timer);timer=null;playIcon()}
function seek(i,manual=true){if(manual)stop();idx=Math.max(0,Math.min(rows().length-1,i));inspect=cur().k;render()}
function play(){if(timer){stop();return}if(idx===rows().length-1||!selected())seek(0);timer=setInterval(()=>{seek(idx+1,false);if(idx===rows().length-1)stop()},1100/parseFloat($('#speed').value));playIcon()}
function focusNode(k,advance=false){
 stop();let list=hits(k),next=list.find(i=>i>=idx+(advance?1:0));if(list.length){seek(next??list.at(-1))}else{inspect=k;render()}
}
function delta(){
 let alt=runs[b],i=rows().findIndex((z,i)=>JSON.stringify(z)!==JSON.stringify(alt[i]));mode='diff';seek(i<0?0:i)
}
function pair(x,y){
 a=x;b=y;
 if(a==='R')seek(hits('retry')[0]);else if(a==='D')seek(hits('branch')[0]);else if(a==='G')seek(hits('model').at(-1));else seek(hits('read')[0]);
}
function transform(){$('#diagram').style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';$('[data-act=fit]').textContent=Math.round(zoom*100)+'%'}
function resetZoom(){dx=dy=0;zoom=1;transform()}
function scale(f){zoom=Math.max(.6,Math.min(2.6,zoom*f));transform()}
function expand(key){const target=$('main');target.className=target.className===key?'':key;resetZoom();source()}
function tab(key){$('main').className='';$('main').dataset.tab=key;$$('nav button').forEach(el=>el.classList.toggle('on',el.dataset.tab===key));source()}
const actions={play,delta,reset(){mode='diff';only=false;hideSame=false;$('#speed').value='1×';tab('map');resetZoom();pair('B','W')},swap(){pair(b,a)},full(){expand('full')},wide(){expand('wide')},only(){only=true;if(!selected())inspect=cur().k;render()},all(){only=false;render()},minus(){scale(1/1.2)},plus(){scale(1.2)},fit:resetZoom,hide(){hideSame=!hideSame;inspector()},help(){stop();$('dialog').showModal()},close(){$('dialog').close()}};
$('#scenario').onchange=e=>pair(e.target.value,e.target.value===b?a:b);
$('#compare').onchange=e=>{let v=e.target.value;if(v===a)pair(b,a);else{b=v;stop();mode='diff';render()}};
$('#seek').oninput=e=>seek(+e.target.value);$('#speed').onchange=()=>{if(timer){stop();play()}};
document.addEventListener('change',e=>{if(e.target.id==='visit')seek(+e.target.value)});
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-node],button');if(!t)return;
 const d=t.dataset;
 if(d.node){if(inspect===d.node&&hits(d.node).length>1){let repeat=hits(d.node);seek(repeat[(repeat.indexOf(idx)+1)%repeat.length])}else focusNode(d.node);$('#diagram [data-node="'+d.node+'"]')?.focus({preventScroll:true})}
 if(d.go)focusNode(d.go,true);
 if(d.index!==undefined)seek(+d.index);
 if(d.tab)tab(d.tab);
 if(d.mode){mode=d.mode;inspector()}
 if(d.case){let k=inspect;pair(d.case,a);focusNode(k)}
 if(d.act)actions[d.act]();
});
let drag=null;
const canvas=$('#canvas');
canvas.onpointerdown=e=>{if(e.target.closest('button,[data-node]'))return;drag=[e.clientX-dx,e.clientY-dy];canvas.setPointerCapture(e.pointerId);canvas.classList.add('moving')};
canvas.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];transform()}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;canvas.classList.remove('moving')};
canvas.ondblclick=e=>{if(!e.target.closest('button,[data-node]'))resetZoom()};
document.addEventListener('keydown',e=>{
 if($('dialog').open)return;
 if(e.key==='Escape'){$('main').className='';resetZoom();source();return}
 if(e.target.closest('select,input,button,a'))return;
 if(e.key==='Enter'&&e.target.closest('[data-node]')){e.preventDefault();focusNode(e.target.closest('[data-node]').dataset.node);return}
 if([' ','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();if(e.key===' ')play();else seek(idx+(e.key==='ArrowRight'?1:-1))}
});
tab('map');render();
