'use strict';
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
globalThis.mountInspector(document,{nodes,edges,scenarios,runs,revision,sourceFiles});
