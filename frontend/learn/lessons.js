// Article order follows the control flow, independently of line-number order.
const lessons = [
{
  "title": "模型说「我会搜索」，为什么有时说完就停了？",
  "intro": "假设你委托助手查深圳的 AI 应用工程师岗位。模型产出的回复可以包含文字，也可以夹带结构化指令。一轮指从收到任务到交还控制权的过程。一步只处理这一轮中的一次模型响应及其相关操作。先排除取消、重试和输出达到上限的情形。",
  "examples": [
    [
      "只有文字",
      "我会继续搜索",
      "筛出 0 个调用",
      "本步完成",
      "队列为空时结束本轮"
    ],
    [
      "带搜索指令",
      "相同文字＋搜索指令",
      "筛出 1 个调用",
      "交给工具服务",
      "正常返回后再问一次"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 566,
      "end": 569,
      "focus": 568,
      "h": "看内容的类型",
      "desc": "把 message.content 想成一排有标签的小纸条。filter 只留下标签为 tool-call 的那几张。第 566 行更早处理了输出到达上限的情形，所以不能把所有停止都归因于没有工具。",
      "code": [
        "        if (finish.kind === 'max-tokens') return { kind: 'max-tokens' }",
        "",
        "        const toolCalls = message.content.filter(block => block.type === 'tool-call')",
        "        if (toolCalls.length === 0) return { kind: 'completed' }"
      ]
    },
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 572,
      "end": 579,
      "focus": 579,
      "h": "把工具结果和停止信号分开",
      "desc": "框架等待整批调用。这里的 result.concluded 表示这批工具是否要求收尾。若没有要求，返回 null，意思是这一步还没要求停止。它不表示搜索结果为空。",
      "code": [
        "          const result = await this.loopCtx.tools.execute({",
        "            calls: toolCalls, signal, agent: this, log: { turn, step },",
        "            maxParallelToolCalls, toolStep: decision.toolStep,",
        "          })",
        "          for (const context of result.additionalContexts) {",
        "            this.inbox.splice('next-step', this.inbox.nextStep.length, 0, [context])",
        "          }",
        "          return result.concluded ? { kind: 'completed' } : null"
      ]
    },
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 357,
      "end": 360,
      "focus": 360,
      "code": [
        "          const stepEnd = await this.step(decision)",
        "          // max-tokens stays sticky: a later completed step must not",
        "          // downgrade the turn outcome.",
        "          if (turnEnds === null || turnEnds.kind !== 'max-tokens') turnEnds = stepEnd"
      ],
      "h": "把这一步的状态交给外层",
      "desc": "step 的结果先保存在 stepEnd。普通路径下，第 360 行把它交给 turnEnds。若本轮先前已经触发过输出上限，后续步骤的普通完成不能抹掉这个原因。"
    },
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 377,
      "end": 383,
      "focus": 382,
      "h": "在退出前再看一次队列",
      "desc": "外层收到结束信号后先通知监听者。如果此时有人补了一句「只查 1–3 年」，收件箱就不再为空。第二次检查可以防止遗漏这条新输入。",
      "code": [
        "        signal.throwIfAborted()",
        "        if (turnEnds && this.inbox.nextStep.length === 0) {",
        "          await this.dispatch.serial('agent/turn-stopping', { turn, signal })",
        "          signal.throwIfAborted()",
        "        }",
        "        if (turnEnds && this.inbox.nextStep.length === 0) break",
        "        target = 'next-step'"
      ]
    }
  ],
  "lesson": "这里假定搜索批次没有要求结束，下一步也获准进入。框架重新拿会话组装请求，模型才有机会根据搜索结果回答。",
  "q": "回复中只有文字，文字里写了一份完整的搜索 JSON。筛选后留下几条工具调用？",
  "options": [
    "0 条",
    "1 条"
  ],
  "why": "判断发生在内容块类型上。文本长得像指令，也过不了第 568 行的筛选。",
  "bridge": "指令已经筛出来了，字符串里的工具名又怎样找到一个能运行的函数？",
  "correct": 0,
  "keyPart": 0,
  "contrast": "框架数的是工具指令，回复里写了什么承诺不影响计数。"
},
{
  "title": "从 tools.execute 到 tool.execute，哪一行真正执行搜索？",
  "intro": "让助手查深圳的 AI 应用工程师岗位，模型只给出工具名和参数。读代码时，你会碰到两个相差一个字母的方法。复数的 tools.execute 接下一批任务，单数的 tool.execute 才去做其中一件。",
  "examples": [
    [
      "允许调用",
      "搜索深圳岗位",
      "找到搜索工具",
      "第 394 行进入函数",
      "函数执行 1 次"
    ],
    [
      "准备时拒绝",
      "搜索深圳岗位",
      "找到搜索工具",
      "第 267 行返回错误",
      "函数执行 0 次"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 572,
      "end": 575,
      "focus": 572,
      "h": "先交给管工具的服务",
      "desc": "这里传的是 calls 数组。假设回复同时要求查深圳和广州，服务收到的是两项任务，还带着取消信号、并发上限和当前步骤。它负责调度，自己并不懂招聘网站。",
      "code": [
        "          const result = await this.loopCtx.tools.execute({",
        "            calls: toolCalls, signal, agent: this, log: { turn, step },",
        "            maxParallelToolCalls, toolStep: decision.toolStep,",
        "          })"
      ]
    },
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 198,
      "end": 200,
      "focus": 198,
      "h": "用工具名找定义",
      "desc": "source.get 结合当前智能体和当前步骤找定义。定义中保存具体实现。随后 source.reject 可以给出拒绝原因。这就解释了为什么列表里看得到工具，实际操作仍可能被挡住。",
      "code": [
        "      visible = this.lookup(call, () => this.source.get(name, agent, exec.toolStep))",
        "      const rejection = this.lookup(call, () => this.source.reject?.(exec))",
        "      if (rejection !== undefined) refusal = { error: rejection }"
      ]
    },
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 265,
      "end": 268,
      "focus": 267,
      "code": [
        "    if (refusal !== undefined) {",
        "      const result = signal.aborted ? toolAbortedBeforeDispatchResult() : toolErrorResult(refusal.error)",
        "      return { kind: 'final-result', exec: execution, result }",
        "    }"
      ],
      "h": "被拒绝的调用在这里返回",
      "desc": "如果准备阶段得到拒绝原因且未取消，先把它转换成错误结果，再提前交给批处理。对照下方的执行入口，注意第 267 行结尾已经返回，程序不会进入本次工具的函数体。"
    },
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 392,
      "end": 395,
      "focus": 394,
      "h": "最后才进入具体函数",
      "desc": "准备和调度通过之后，框架取出先前确定的定义。exec.arguments 装着「深圳 AI 应用工程师」这样的参数，exec 还携带本次执行的上下文。await 等到工具返回，下一行才把正常返回值包装起来。",
      "code": [
        "      const tool = this.capturedDefinition(exec)",
        "      state.bodyInvoked = true",
        "      const returned = await tool.execute(exec.arguments, exec)",
        "      const result = this.createSuccessResult(exec, tool, returned)"
      ]
    }
  ],
  "lesson": "真实记录里，发现分派只能说明服务收到了任务。要证明搜索确实发生，还得分别查工具入口和网络响应，工具也可能直接命中缓存。",
  "q": "日志显示第 572 行已运行。要进一步确认进入了具体搜索实现，应检查哪一行？",
  "options": [
    "第 267 行",
    "第 394 行"
  ],
  "why": "第 267 行会把准备阶段的错误提前交还。只有第 394 行才调用单个工具。查日志时还要确认两条记录属于同一次调用。",
  "bridge": "如果工具没有运行，为什么会话中依然出现了一条工具结果？",
  "correct": 1,
  "keyPart": 2,
  "contrast": "函数执行次数的分界在准备阶段。拒绝时直接返回。"
},
{
  "title": "工具被拒绝，模型怎么知道出了什么事？",
  "intro": "助手想读取一个受限目录。假如框架悄悄跳过读取，下一次上下文里就只有请求，没有答复。把拒绝也作为调用结果，模型才有机会解释原因或换一条获准的路径。",
  "examples": [
    [
      "明确拒绝",
      "读取受限文件",
      "记录拒绝原因",
      "构造错误结果",
      "跳过文件读取"
    ],
    [
      "没有拒绝",
      "读取普通文件",
      "未发现拒绝",
      "继续后续检查",
      "通过后才可执行"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 198,
      "end": 202,
      "focus": 200,
      "h": "留下拒绝的具体原因",
      "desc": "可选的 reject 函数若返回一个原因，框架把它记到 refusal。查找过程中抛出的异常也会在这里被接住。只凭一个失败状态，无法区分权限规则、查找异常等原因。",
      "code": [
        "      visible = this.lookup(call, () => this.source.get(name, agent, exec.toolStep))",
        "      const rejection = this.lookup(call, () => this.source.reject?.(exec))",
        "      if (rejection !== undefined) refusal = { error: rejection }",
        "    } catch (error: unknown) {",
        "      refusal = { error }"
      ]
    },
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 265,
      "end": 268,
      "focus": 267,
      "h": "在执行前结束准备",
      "desc": "在没有取消的情况下，toolErrorResult 把原因变成调用结果，final-result 交给外层结算。如果调用已经取消，这里走的是执行前取消的分支。两种情况都无需进入工具体。",
      "code": [
        "    if (refusal !== undefined) {",
        "      const result = signal.aborted ? toolAbortedBeforeDispatchResult() : toolErrorResult(refusal.error)",
        "      return { kind: 'final-result', exec: execution, result }",
        "    }"
      ]
    },
    {
      "path": "packages/core/tools/src/batch.ts",
      "start": 256,
      "end": 262,
      "focus": 258,
      "h": "让错误进入会话",
      "desc": "本例开启批次日志。结果消息里保留 callId、content 和 isError，模型能把拒绝和原请求对上。错误状态说明调用未顺利完成，单独看它无法确定失败发生在哪一层。",
      "code": [
        "      agent!.session.append('tool/result', {",
        "        turn, step,",
        "        message: createToolResultMessage({ callId: block.id, content: result.content, isError: result.isError }),",
        "        ...result.error?.info ? { error: result.error.info } : {},",
        "        ...result.meta !== undefined ? { meta: result.meta } : {},",
        "      }, {",
        "        surfaceOp: 'append',"
      ]
    }
  ],
  "lesson": "这一课只追踪工具准备阶段的一条拒绝路径。权限规则由谁配置、是否需要人工审批，还需要查看具体工具来源和所启用的插件。",
  "q": "想证明工具在准备阶段被拒绝，哪条证据更充分？",
  "options": [
    "结果带有 isError",
    "同一次调用在第 267 行提前返回"
  ],
  "why": "文件读取函数先执行再报错，也能得到错误结果。要区分两条路径，查准备阶段是否提前返回。",
  "bridge": "一次读两个文件，两份结果靠什么回到各自的请求上？",
  "correct": 1,
  "keyPart": 1,
  "contrast": "提前返回的错误也能作为工具结果交给调用方。"
},
{
  "title": "两份搜索结果，怎样避免张冠李戴？",
  "intro": "模型先问深圳，再问广州。广州先查完。如果按照返回顺序把第一份数据塞给深圳，两个城市就串了。框架为每次调用保留原始编号，这里把长编号缩写成 A、B。",
  "examples": [
    [
      "正常结果",
      "深圳搜索 A",
      "记录调用 A",
      "返回两条岗位",
      "A · 成功"
    ],
    [
      "失败结果",
      "深圳搜索 A",
      "记录调用 A",
      "返回访问错误",
      "A · 错误"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/tools/src/batch.ts",
      "start": 243,
      "end": 249,
      "focus": 247,
      "h": "登记一次尝试",
      "desc": "start 在启用日志时追加 tool/call，记下工具名称、参数和 block.id。末尾的 seq 是这条会话事件的位置。调用编号用来配对，位置用来回查记录。",
      "code": [
        "  start(block: ToolCallBlock): SessionSeq | undefined {",
        "    if (this.input.log === undefined) return undefined",
        "    const { agent, log: { turn, step } } = this.input",
        "    // oxlint-disable-next-line typescript/no-non-null-assertion -- ToolBatchInput requires agent whenever log is provided",
        "    return agent!.session.append('tool/call', {",
        "      turn, step, callId: block.id, name: block.name, arguments: block.arguments,",
        "    }).seq"
      ]
    },
    {
      "path": "packages/core/tools/src/batch.ts",
      "start": 253,
      "end": 265,
      "focus": 258,
      "h": "封装结果消息",
      "desc": "提交结果时再次使用同一个 block.id，并把最初那条记录的位置写进 sourceEventSeqs。这样既能回答「这是给谁的答复」，又能回到「当时请求了什么」。",
      "code": [
        "    if (this.input.log !== undefined) {",
        "      const { agent, log: { turn, step } } = this.input",
        "      // oxlint-disable-next-line typescript/no-non-null-assertion -- ToolBatchInput requires agent whenever log is provided",
        "      agent!.session.append('tool/result', {",
        "        turn, step,",
        "        message: createToolResultMessage({ callId: block.id, content: result.content, isError: result.isError }),",
        "        ...result.error?.info ? { error: result.error.info } : {},",
        "        ...result.meta !== undefined ? { meta: result.meta } : {},",
        "      }, {",
        "        surfaceOp: 'append',",
        "        // oxlint-disable-next-line typescript/no-non-null-assertion -- start records a call seq whenever this batch logs results",
        "        sourceEventSeqs: [callSeq!],",
        "      })"
      ]
    },
    {
      "path": "packages/core/session/src/surface.ts",
      "start": 140,
      "end": 146,
      "focus": 145,
      "h": "提取要给模型看的内容",
      "desc": "整理历史时，tool/result 取出的是已经构造好的消息。助手回复里本来就有调用指令，所以过程日志不必作为一条额外对话再发一次。",
      "code": [
        "    case 'assistant/message': {",
        "      if (event.data.message.content.length === 0) return null",
        "      return event.data.message",
        "    }",
        "    case 'tool/result': {",
        "      return event.data.message",
        "    }"
      ]
    }
  ],
  "lesson": "这个例子说明配对机制，并没有假设并发调用一定按完成顺序提交。即使调度器保持原顺序，编号也仍然有意义。",
  "q": "两次都调用同名搜索工具，哪一项能将深圳结果与原请求配对？",
  "options": [
    "调用编号",
    "工具名"
  ],
  "why": "名字标识能力。编号标识这一次使用能力的请求。",
  "bridge": "一次操作有编号，跨越多步的任务清单又由谁维护？",
  "correct": 0,
  "keyPart": 1,
  "contrast": "成败由错误标志区分，配对用的编号保持不变。"
},
{
  "title": "待办清单能阻止助手重复做事吗？",
  "intro": "助手拆出「收集岗位」「筛选经验」「生成表格」三项工作。下一步它交回了两条几乎相同的收集任务。框架能校验清单写得是否合规，却无法凭清单证明工作真的完成。",
  "examples": [
    [
      "重复标题",
      "收集岗位 × 2",
      "去除首尾空格",
      "集合查到同名",
      "拒绝这次写入"
    ],
    [
      "标题不同",
      "收集、筛选",
      "内容有效",
      "状态符合限制",
      "写入会话"
    ]
  ],
  "parts": [
    {
      "path": "packages/todo/tool-todo/src/index.ts",
      "start": 125,
      "end": 132,
      "focus": 129,
      "h": "先整理文字，再查重",
      "desc": "trim 会去掉两端空白。空内容直接报错，已经出现过的文字也会触发错误。写成「搜集岗位」和「收集岗位」则可能通过，两句话含义相近，字符串却不同。",
      "code": [
        "    const content = item.content.trim()",
        "    if (content.length === 0) {",
        "      throw new ToolArgsError([`todos[${index}].content must be a non-empty string`])",
        "    }",
        "    if (seen.has(content)) {",
        "      throw new ToolArgsError([`todos[${index}].content duplicates ${JSON.stringify(content)}`])",
        "    }",
        "    seen.add(content)"
      ]
    },
    {
      "path": "packages/todo/tool-todo/src/index.ts",
      "start": 133,
      "end": 139,
      "focus": 136,
      "h": "限制同时进行的工作",
      "desc": "每遇到一项 in_progress，计数就加一。配置不允许并行时，第二项进行中的任务会让整份清单校验失败。这里约束的是进度标记，实际工具调度另有负责的代码。",
      "code": [
        "    if (item.status === 'in_progress') active++",
        "    todos.push({ content, status: item.status as TodoItem['status'] })",
        "  }",
        "  if (!allowParallel && active > 1) {",
        "    throw new ToolArgsError([`at most one task may be in_progress (got ${active})`])",
        "  }",
        "  return todos"
      ]
    },
    {
      "path": "packages/todo/tool-todo/src/index.ts",
      "start": 232,
      "end": 238,
      "focus": 238,
      "h": "明确把清单写给谁",
      "desc": "调用方先完成转换，再确认当前工具有归属的智能体。没有归属就找不到会话，框架会报错。成功的清单作为 todo/write 追加到对应会话。",
      "code": [
        "      const todos = toTodoList(args.todos, allowParallel)",
        "      if (!exec.agent) {",
        "        // The list is per-agent-session state; a non-agent caller (no owning",
        "        // session) has nowhere to write it. Reject rather than silently no-op.",
        "        throw new ToolContextUnavailableError('todo_write requires an owning agent session')",
        "      }",
        "      exec.agent.session.append('todo/write', { todos })"
      ]
    }
  ],
  "lesson": "要验收「筛选经验已完成」，仍要抽查原始岗位与筛选条件。状态更新本身只证明有人把任务标成了完成。",
  "q": "清单已有「查岗位」。再添加「 查岗位 」时，框架怎么处理？",
  "options": [
    "自动合并两项",
    "拒绝这次写入"
  ],
  "why": "去掉两端空格后，两条文本完全一样。第二条在查重时被拦住。",
  "bridge": "清单记录进展。用户切到计划模式时，正在执行的步骤怎么接收变化？",
  "correct": 1,
  "keyPart": 0,
  "contrast": "去掉空格后再查重，第二条重复内容会终止转换。"
},
{
  "title": "点击计划模式后，为什么要等下一步？",
  "intro": "助手正在查岗位，你临时要求「先给我方案，暂时别执行」。如果在一次处理的中途直接改写上下文，同一步前后看到的指令可能不一致。这里跟踪一次待生效的模式选择。",
  "examples": [
    [
      "本步获准",
      "用户选择计划模式",
      "步骤检查通过",
      "提交模式变化",
      "按需附上说明"
    ],
    [
      "本步拒绝",
      "用户选择计划模式",
      "步骤检查拒绝",
      "沿用原决定",
      "这次不提交变化"
    ]
  ],
  "parts": [
    {
      "path": "packages/plan/plan-mode/src/index.ts",
      "start": 240,
      "end": 246,
      "focus": 241,
      "h": "先取得原来的步骤决定",
      "desc": "next 让其他步骤检查先工作。返回拒绝或者已经取消时，当前处理直接返回。只有获准后，才会调用 onBoundary 读取这次会话待处理的选择。",
      "code": [
        "      const decision = await next()",
        "      if (decision.kind === 'reject' || signal.aborted) return decision",
        "      let narration: UserMessage | undefined",
        "      try {",
        "        narration = this.onBoundary(agent.session)",
        "      } catch (error) {",
        "        ctx.logger.warn('dsh-plan-mode: failed to append selected plan mode at step start: %o', error)"
      ]
    },
    {
      "path": "packages/plan/plan-mode/src/index.ts",
      "start": 505,
      "end": 517,
      "focus": 513,
      "h": "比对待生效与已记录状态",
      "desc": "如果目标状态和当前状态相同，删除待办意图就够了。若状态不同，先写入 plan/mode 事件，写入成功后再清掉意图。这一顺序为写入失败后的重试保留了机会。",
      "code": [
        "  private onBoundary(session: Session): UserMessage | undefined {",
        "    const pending = this.pendingIntents.get(session)",
        "    if (pending === undefined) return",
        "    const target = pending.active",
        "    if (target === this.loggedActive(session)) {",
        "      this.pendingIntents.delete(session)",
        "      return",
        "    }",
        "    session.append('plan/mode', { active: target })",
        "    // Delete only after append succeeds so a later accepted in-turn pre-step",
        "    // can retry a failed durable write.",
        "    this.pendingIntents.delete(session)",
        "    if (pending.narrate) return this.narration(target)"
      ]
    },
    {
      "path": "packages/plan/plan-mode/src/index.ts",
      "start": 249,
      "end": 252,
      "focus": 252,
      "h": "决定是否告诉模型",
      "desc": "状态更新和给模型增加文字说明是两个动作。没有 narration 时沿用原决定。有说明时，才把它追加到这一步的消息列表。",
      "code": [
        "      this.offerExit(agent)",
        "      return narration === undefined",
        "        ? decision",
        "        : { ...decision, messages: [...decision.messages, narration] }"
      ]
    }
  ],
  "lesson": "这里讲的是模式切换的生效时间。要确认特定工具是否受限制，还要看对应的工具策略。",
  "q": "已处于计划模式，再选一次相同模式，新增几条模式事件？",
  "options": [
    "0 条",
    "1 条"
  ],
  "why": "相同目标在第 509–511 行就返回了，避免同一次状态被重复记录。",
  "bridge": "模式可以按需进入，长篇操作手册也可以等需要时再读吗？",
  "correct": 0,
  "keyPart": 0,
  "contrast": "步骤已被拒绝时，待处理的选择不会在此处提交。"
},
{
  "title": "技能目录里有名字，为什么还要再读一次？",
  "intro": "把「岗位筛选规范」想成一份很长的操作手册。每次请求都附带所有手册，用户只问一句话也要传很多无关文字。可以先给模型目录，确定需要哪本后再取正文。",
  "examples": [
    [
      "允许加载",
      "选中筛选规范",
      "目录中可见",
      "读取并复核",
      "取得技能正文"
    ],
    [
      "禁止调用",
      "选中筛选规范",
      "目录中可见",
      "模型无权调用",
      "读取正文前停止"
    ]
  ],
  "parts": [
    {
      "path": "packages/skill/tool-skill/src/index.ts",
      "start": 174,
      "end": 178,
      "focus": 175,
      "h": "在当前范围内找摘要",
      "desc": "lookup 带着当前智能体的查找条件。先按技能名和可用性筛选，再排除明确排除的项目。旧对话里曾经出现的名字，当前未必还能找到。",
      "code": [
        "      const lookup = exec.agent === undefined ? { signal: exec.signal } : await lookupFor(exec.agent, exec.signal)",
        "      const summary = (await ctx.skills.list(lookup)).find(skill => skill.name === args.name && usable(lookup, skill))",
        "      if (!summary || excludedSkills.has(args.name)) {",
        "        throw new SkillError(`skill \"${args.name}\" is unknown or no longer available`, 'SKILL_NOT_FOUND')",
        "      }"
      ]
    },
    {
      "path": "packages/skill/tool-skill/src/index.ts",
      "start": 179,
      "end": 184,
      "focus": 182,
      "h": "检查调用资格后取详情",
      "desc": "第 179 行检查摘要标明的模型调用资格。通过后才用 get 读取详情。两次读取之间资源可能变化，所以取得的对象还要再检查一次。",
      "code": [
        "      if (!isModelInvocable(summary)) {",
        "        throw new SkillError(`skill \"${args.name}\" is not available for model invocation`, 'SKILL_NOT_MODEL_INVOCABLE')",
        "      }",
        "      const skill = await ctx.skills.get(args.name, lookup)",
        "      if (!skill || !usable(lookup, skill)) {",
        "        throw new SkillError(`skill \"${args.name}\" is unknown or no longer available`, 'SKILL_NOT_FOUND')"
      ]
    },
    {
      "path": "packages/skill/tool-skill/src/index.ts",
      "start": 186,
      "end": 194,
      "focus": 193,
      "h": "把真正的内容交回去",
      "desc": "详情也要允许模型调用。返回值包含名称、提供方、定位信息和 content。读到「经验限定为 1–3 年或 3–5 年」还只是拿到了规则，筛选工作需要后续执行。",
      "code": [
        "      if (!isModelInvocable(skill)) {",
        "        throw new SkillError(`skill \"${args.name}\" is not available for model invocation`, 'SKILL_NOT_MODEL_INVOCABLE')",
        "      }",
        "      return {",
        "        name: skill.name,",
        "        provider: skill.provider,",
        "        ...located(skill.resourceBase),",
        "        content: skill.content,",
        "      }"
      ]
    }
  ],
  "lesson": "目录解决发现问题，正文提供操作方法。若缺少访问招聘网站的能力，单给一份写得很好的操作手册也不能完成查询。",
  "q": "技能摘要检查通过，但详情在读取前已被移除，接下来会怎样？",
  "options": [
    "报告技能不可用",
    "把旧摘要当作正文"
  ],
  "why": "读取详情后还会复核可用性。旧摘要只提供索引，不能代替当前可用的正文。",
  "bridge": "如果已知道怎样调查，怎样把一部分工作交给另一个智能体？",
  "correct": 0,
  "keyPart": 1,
  "contrast": "能看见摘要，还要通过调用资格检查才会取详情。"
},
{
  "title": "委派给子智能体，父级拿到了什么？",
  "intro": "你让主助手筛选深圳岗位，再委派另一个助手核实招聘来源。子任务需要自己的执行配置、任务说明和交付目标。主助手收到「已启动」时，不能立刻把岗位标成已核实。",
  "examples": [
    [
      "正常启动",
      "核实来源",
      "模型路线已检查",
      "启动子任务",
      "只拿到启动回执"
    ],
    [
      "提供方变化",
      "核实来源",
      "模型路线已检查",
      "提供方已更换",
      "终止本次启动"
    ]
  ],
  "parts": [
    {
      "path": "packages/subagent/tool-subagent/src/index.ts",
      "start": 333,
      "end": 338,
      "focus": 333,
      "h": "防止准备过程中换了执行者",
      "desc": "检查子任务的模型路线需要等待。等它回来后，如果同一个名字下的提供方已经换了，之前的判断未必还适用。框架再次核对对象，不匹配就抛出错误。",
      "code": [
        "          if (ctx.subagents.getProvider(config.provider) !== subagentProvider) {",
        "            throw new SubagentError(",
        "              `subagent provider \"${config.provider}\" changed while resolving the child LLM route; retry the delegation`,",
        "              'PROVIDER_CHANGED',",
        "            )",
        "          }"
      ]
    },
    {
      "path": "packages/subagent/tool-subagent/src/index.ts",
      "start": 341,
      "end": 348,
      "focus": 343,
      "h": "组装子任务需要的材料",
      "desc": "prompt 是交给子任务的具体工作，parent 保留父级关联。角色预设、模型选项和深度限制按条件加入。仅从这一段还推不出是否继承完整对话。",
      "code": [
        "        const maxDepth = ctx.subagents.resolveMaxDepth(config.maxDepth)",
        "        const request = {",
        "          prompt: [{ type: 'text', text: args.prompt }] as ContentBlock[],",
        "          parent,",
        "          ...agentPreset === undefined ? {} : { agentPreset },",
        "          ...requestedChildAgentOptions !== undefined ? { agentOptions: requestedChildAgentOptions } : {},",
        "          ...maxDepth !== undefined ? { maxDepth } : {},",
        "        }"
      ]
    },
    {
      "path": "packages/subagent/tool-subagent/src/index.ts",
      "start": 350,
      "end": 358,
      "focus": 358,
      "h": "分辨启动和交付",
      "desc": "delivery 设为 parent 描述结果应该送给谁。当前工具返回的只有 activation 和名称。若要证明来源核实完毕，必须接着找子任务完成、交付并被父级使用的记录。",
      "code": [
        "        const started = await ctx.subagents.startActivation({",
        "          provider: config.provider,",
        "          label: args.description,",
        "          ...args.name === undefined ? {} : { name: args.name },",
        "          ...request,",
        "          signal: exec.signal,",
        "          delivery: 'parent',",
        "        })",
        "        return { kind: 'activation' as const, name: started.name }"
      ]
    }
  ],
  "lesson": "实战中可以给子任务一条只有它看过的材料，检查父级最终引用的是子任务结论，还是未经核对的原始描述。",
  "q": "收到 activation 和子任务名称后，当前有哪些证据？",
  "options": [
    "已完成调查",
    "已启动子任务"
  ],
  "why": "启动之后还要等待执行和交付。要证明核实完成，需要继续寻找子任务的输出。",
  "bridge": "父级和子级交付的消息如何被会话保存，监听者又在何时收到通知？",
  "correct": 1,
  "keyPart": 0,
  "contrast": "提供方变了，刚才完成的检查便不能直接沿用。"
},
{
  "title": "观察者收到通知时，新记录已经在日志里了吗？",
  "intro": "你准备做一个实时面板。每次工具返回时，面板都要读取刚追加的结果。如果通知先发，读出来的可能仍是旧状态。跟踪单条事件提交路径，可以确定读取发生的先后关系。",
  "examples": [
    [
      "正常提交",
      "工具结果",
      "验证下一条记录",
      "追加日志与数据",
      "再调用观察者"
    ],
    [
      "校验失败",
      "不合规记录",
      "验证未通过",
      "未进入追加",
      "本次没有通知"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/session-store/src/index.ts",
      "start": 481,
      "end": 484,
      "focus": 482,
      "h": "先检查记录能否接在后面",
      "desc": "提交入口先让 surfaceManager 验证下一条事件。若校验抛错，后面的追加和回调都不会运行。这样就能把输入不合法与观察者失败分开。",
      "code": [
        "  private commit(event: SessionEvent, entry: SessionEntry | undefined): void {",
        "    this.surfaceManager.validateNext(event)",
        "",
        "    if (entry !== undefined) entry.appending = true"
      ]
    },
    {
      "path": "packages/core/session-store/src/index.ts",
      "start": 486,
      "end": 489,
      "focus": 489,
      "h": "拿到监听者名单",
      "desc": "collectSessionCallbacks 收集这一刻要通知的函数。把电话号码抄在纸上和拨出电话是两件事，这里只是准备名单，尚未调用。",
      "code": [
        "      const callbackArgs: unknown[] = [this, event]",
        "      const callbacks = entry === undefined",
        "        ? undefined",
        "        : collectSessionCallbacks(entry.emitCtx, [entry.carrier, 'session/event', ...callbackArgs])"
      ]
    },
    {
      "path": "packages/core/session-store/src/index.ts",
      "start": 490,
      "end": 498,
      "focus": 493,
      "h": "追加后再通知",
      "desc": "新事件先进入内存日志，再交给数据对象，之后才调用这组观察者。finally 负责恢复追加状态。若数据对象抛错，不能靠先前的内存追加推断写入完整成功。",
      "code": [
        "      this.log.push(event)",
        "      this.data.append([event])",
        "      if (entry !== undefined && callbacks !== undefined) {",
        "        invokeContainedSessionObservers(entry.emitCtx, 'session/event', entry.id, callbackArgs, callbacks)",
        "      }",
        "    } finally {",
        "      if (entry !== undefined) {",
        "        entry.appending = false",
        "        if (entry.detachRequested && entry.announcement !== 'dispatching') entry.detach()"
      ]
    }
  ],
  "lesson": "这段代码能解释观察者在何时读取内存。要判断进程重启后还能否恢复，还要检查存储实现、持久化时机和恢复结果。",
  "q": "只知道 log.push 已执行，可以确认哪件事？",
  "options": [
    "内存日志已追加",
    "重启后一定能恢复"
  ],
  "why": "push 更新内存数组。磁盘持久化有独立的实现和完成条件。",
  "bridge": "日志里有每次开始和结束，模型也需要看到这些过程记录吗？",
  "correct": 0,
  "keyPart": 0,
  "contrast": "验证在追加之前，失败的记录走不到观察者。"
},
{
  "title": "为什么五条记录只整理出三条消息？",
  "intro": "deriveMessages 可以读作「从会话整理出当前能用的消息」。日志保留为调试服务的过程，模型则需要可继续的对话。假设从日志里选出五条代表性记录，助手的回复已经包含搜索指令 A。",
  "examples": [
    [
      "追加结果",
      "上次已有 2 条消息",
      "只读新增位置",
      "加入工具结果",
      "得到 3 条消息"
    ],
    [
      "替换历史",
      "旧消息仍在缓存",
      "内容版本改变",
      "清空旧缓存",
      "按新内容重建"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 709,
      "end": 710,
      "focus": 710,
      "h": "谁向会话要消息",
      "desc": "buildRequest 在组织模型请求时调用会话的 deriveMessages。boundaryMessages 表示这一次取出的消息列表。这里没有发出网络请求，也没有调用模型总结历史。",
      "code": [
        "    deepFreeze(header)",
        "    const boundaryMessages = session.deriveMessages()"
      ]
    },
    {
      "path": "packages/core/session-store/src/index.ts",
      "start": 573,
      "end": 582,
      "focus": 577,
      "h": "分清日志和可见范围",
      "desc": "surface.nodes 存的是当前可见记录的位置。只追加内容时，从上次处理到的位置继续。如果之前的内容被替换，版本号变了，旧缓存就不再可靠，必须先清空。",
      "code": [
        "  deriveMessages(): Message[] {",
        "    const surface = this.surface",
        "    const nodes = surface.nodes",
        "    const generation = surface.contentGeneration",
        "    if (generation !== this.derivedGeneration) {",
        "      this.derived = []",
        "      this.derivedNodes = 0",
        "      this.derivedGeneration = generation",
        "    }",
        "    for (const seq of nodes.slice(this.derivedNodes)) {"
      ]
    },
    {
      "path": "packages/core/session-store/src/index.ts",
      "start": 586,
      "end": 594,
      "focus": 590,
      "h": "转换单条记录，再收集有效消息",
      "desc": "根据位置从日志取出事件，逐条交给转换函数。只有返回了消息才追加。derivedNodes 记录处理过的位置数，而非产出的消息数，因为一次转换也可能返回空值。",
      "code": [
        "      const msg = this.deriveEventMessage(this.log[seq]!)",
        "      // A surface node is one of the five message-producing types, but an",
        "      // empty-content assistant/message (a max-tokens step that hosts only",
        "      // usage) derives to null and must not enter the transcript.",
        "      if (msg) this.derived.push(msg)",
        "    }",
        "    this.derivedNodes = nodes.length",
        "    return [...this.derived]",
        "  }"
      ]
    },
    {
      "path": "packages/core/session/src/surface.ts",
      "start": 140,
      "end": 146,
      "focus": 145,
      "h": "工具结果取什么",
      "desc": "助手消息自身带有调用指令，工具返回值又有对应的调用编号。把登记调用的过程记录再放一遍，模型就会多看一次同一动作。这里取出的是 tool/result 里的消息本身。",
      "code": [
        "    case 'assistant/message': {",
        "      if (event.data.message.content.length === 0) return null",
        "      return event.data.message",
        "    }",
        "    case 'tool/result': {",
        "      return event.data.message",
        "    }"
      ]
    },
    {
      "path": "packages/core/agent-loop/src/agent.ts",
      "start": 717,
      "end": 721,
      "focus": 719,
      "h": "回到调用处，把列表放进请求",
      "desc": "messages 让模型接着对话，toolHistory 由会话单独提供，tools 列出当前可用能力。第 719 行把刚才得到的消息列表放入框架请求对象。最终协议格式还要看模型适配器。",
      "code": [
        "    const request = markAgentLoopRequest(Object.freeze({",
        "      ...header.config,",
        "      messages: boundaryMessages,",
        "      toolHistory: session.toolHistory(),",
        "      ...header.tools !== undefined ? { tools: header.tools } : {},"
      ]
    }
  ],
  "lesson": "返回时用展开语法复制外层数组，消息对象仍可能共享。历史被替换后，即便日志能查到原文，也要检查原文是否仍在当前可见范围。",
  "q": "可见项数量不变，但原文替换成了摘要且内容版本已变化。这次如何处理缓存？",
  "options": [
    "跳过重算",
    "清空后重新整理"
  ],
  "why": "长度一样不代表内容一样。第 577 行比较内容版本，检测发生在历史内部的变化。",
  "bridge": "除了这份对话，系统指令又是怎么拼出来的？",
  "correct": 1,
  "keyPart": 1,
  "contrast": "决定增量读取还是重新整理的是内容版本。"
},
{
  "title": "为什么配置里有一段提示，模型却看不到？",
  "intro": "你把「只展示深圳岗位」加进系统提示，却发现最终提示里没有这句话。先拿到组装好的各段指令，顺着排序、变量替换和过滤三个地方检查，比继续改措辞更有用。",
  "examples": [
    [
      "正常段落",
      "地区规则启用",
      "按次序排入",
      "替换地区变量",
      "显示深圳规则"
    ],
    [
      "停用段落",
      "地区规则停用",
      "仍可出现在配置里",
      "渲染时过滤",
      "最终文本没有这段"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/system-prompt/src/index.ts",
      "start": 307,
      "end": 309,
      "focus": 308,
      "h": "多个插件都提供文字，先放谁",
      "desc": "先按 order 相减得到先后顺序。两个数相同，才按名字比较。这样两个来源即使给出一样的顺序，也有稳定的比较依据。",
      "code": [
        "function comparePromptSections(a: PromptSection, b: PromptSection): number {",
        "  return a.order - b.order || compareNames(a.name, b.name)",
        "}"
      ]
    },
    {
      "path": "packages/core/system-prompt/src/index.ts",
      "start": 807,
      "end": 810,
      "focus": 809,
      "h": "在变换之后再排序",
      "desc": "这里先复制经过处理的段落列表，再调用刚才的比较函数。调试时应该看处理之后的列表，而不能只照着配置文件里的书写顺序猜。",
      "code": [
        "    const presentation: PromptPresentation = {",
        "      ...transformed,",
        "      sections: [...transformed.sections].sort(comparePromptSections),",
        "    }"
      ]
    },
    {
      "path": "packages/core/system-prompt/src/index.ts",
      "start": 354,
      "end": 360,
      "focus": 356,
      "h": "得到模型能读的连续文本",
      "desc": "先去掉带 retire 标记的段落。interpolate 为 false 时保留字面文本，其他段落按变量展开。再修剪两端空白、跳过空段、用两个换行连接。",
      "code": [
        "export function renderPrompt(assembly: PromptAssembly): string {",
        "  return assembly.sections.filter(section => !section.retire)",
        "    .map(section => section.interpolate === false ? section.text : interpolate(section, assembly.variables, 'section'))",
        "    .map(text => text.trim())",
        "    .filter(text => text.length > 0)",
        "    .join('\\n\\n')",
        "}"
      ]
    }
  ],
  "lesson": "一段规则消失，可能是该段被停用，也可能是替换变量后只剩空白。两次现象相同，要分别查过滤前的段落和替换后的值。",
  "q": "一段非空的启用文本把 interpolate 设为 false。渲染时怎么处理？",
  "options": [
    "删除整段",
    "按字面保留"
  ],
  "why": "开关只决定使用原文还是替换变量。停用标记和最终空白检查才控制这里的删除。",
  "bridge": "提示拼得再精简，长对话还是会不断增长。上下文压缩要保留什么？",
  "correct": 1,
  "keyPart": 2,
  "contrast": "停用的段落不会参加后面的变量替换。"
},
{
  "title": "把二十页对话压成一页，怎样防止交接丢失？",
  "intro": "助手已经查过六家公司。下一次还得记住地域、已核实的来源和待确认的岗位。压缩器要让模型生成一份交接内容。这里跟踪基础压缩实现的摘要生成阶段。",
  "examples": [
    [
      "有正文",
      "待压缩的消息",
      "附加交接指令",
      "提取到有效文字",
      "可包装成摘要"
    ],
    [
      "只有空白",
      "待压缩的消息",
      "附加交接指令",
      "检查后没有正文",
      "抛出摘要错误"
    ]
  ],
  "parts": [
    {
      "path": "packages/compaction/compaction-basic/src/summarizer.ts",
      "start": 122,
      "end": 128,
      "focus": 126,
      "h": "把原材料和任务说明放在一起",
      "desc": "复制输入消息后，再附上一条要求生成交接摘要的用户消息。压缩本身也有模型调用和开销，和简单删掉最旧几行的效果不同。",
      "code": [
        "  const messages: RequestMessage[] = [",
        "    ...input.messages,",
        "    deepFreeze({",
        "      role: 'user',",
        "      content: [{ type: 'text', text: COMPACTION_INSTRUCTION }],",
        "    }),",
        "  ]"
      ]
    },
    {
      "path": "packages/compaction/compaction-basic/src/summarizer.ts",
      "start": 140,
      "end": 148,
      "focus": 146,
      "h": "先看结束状态，再看内容",
      "desc": "流式结果逐块交给组装器。结束原因异常就抛错，即便正常结束，若所有文字去掉空白后都为空，仍然不接受结果。",
      "code": [
        "  for await (const chunk of ctx.llm.stream(options)) assembler.push(chunk)",
        "  const error = finishError(assembler.finish)",
        "  if (error !== undefined) throw error",
        "",
        "  const rawOutput = assembler.blocks()",
        "  const summary = summaryText(rawOutput)",
        "  if (!summary.some(block => block.text.trim().length > 0)) {",
        "    throw new Error('summarization produced no text summary content')",
        "  }"
      ]
    },
    {
      "path": "packages/compaction/compaction-basic/src/summarizer.ts",
      "start": 165,
      "end": 170,
      "focus": 168,
      "h": "给将来的读者标明摘要范围",
      "desc": "包装函数把说明、开始标记、摘要正文和结束标记排在一起。下一步读者可以识别这是旧内容的压缩表示。这里看不到替换操作是否已写入会话。",
      "code": [
        "export function frameSummary(summary: readonly ContentBlock[]): ContentBlock[] {",
        "  return [",
        "    { type: 'text', text: `${CHECKPOINT_PREAMBLE}\\n\\n${SUMMARY_OPEN_TAG}` },",
        "    ...summary,",
        "    { type: 'text', text: SUMMARY_CLOSE_TAG },",
        "  ]"
      ]
    }
  ],
  "lesson": "非空检查守住了最低要求，无法判断「只查深圳」是否被遗漏。可以埋入一条唯一的岗位编号，分别检查摘要和压缩后的首次请求。",
  "q": "摘要有一段非空文字，却遗漏了深圳这个条件。只看第 146 行的检查会怎样？",
  "options": [
    "通过非空检查",
    "自动识别遗漏"
  ],
  "why": "第 146 行只检查文字是否存在。验证事实有没有保留，需要把原始约束与摘要逐项比对。",
  "bridge": "一次请求也可能给出多条工具调用。能不能把它们一起执行？",
  "correct": 0,
  "keyPart": 1,
  "contrast": "摘要中至少要有一段去掉空白后仍有内容的文字。"
},
{
  "title": "三个读取、一项写入、再一次读取，能一起跑吗？",
  "intro": "假设前三项读取互不影响，第四项更新共享清单，第五项依赖新清单。全串行会浪费等待时间，全并行又可能读到旧数据。把单次调用的安全判断与整批调度分开看。",
  "examples": [
    [
      "允许并行",
      "读取 A、B、C",
      "三项都声明安全",
      "进入受限并行池",
      "写入独占，再读 D"
    ],
    [
      "B 需要独占",
      "读取 A、B、C",
      "B 被判为独占",
      "在 B 之前停下",
      "B 完成后才轮到 C"
    ]
  ],
  "parts": [
    {
      "path": "packages/core/tools/src/pipeline.ts",
      "start": 170,
      "end": 178,
      "focus": 174,
      "h": "单次判断看参数",
      "desc": "一个工具可以根据具体输入决定这次调用能否并行。没有提供判断函数、函数抛错或没有严格返回 true 时，框架都采取保守的独占方式。",
      "code": [
        "  executionMode(exec: ToolExecutionInput): ToolExecutionMode {",
        "    try {",
        "      const tool = this.resolveExecution(exec)",
        "      if (!tool?.isConcurrencySafe) return { kind: 'exclusive' }",
        "      const concurrencySafe: unknown = tool.isConcurrencySafe(exec.arguments)",
        "      return concurrencySafe === true ? { kind: 'parallel' } : { kind: 'exclusive' }",
        "    } catch {",
        "      // Preparation repeats the lookup and settles the call with its failure.",
        "      return { kind: 'exclusive' }"
      ]
    },
    {
      "path": "packages/core/tools/src/batch.ts",
      "start": 79,
      "end": 85,
      "focus": 81,
      "h": "首项决定候选范围",
      "desc": "如果第一项独占，候选只有这一项。可以并行时，先把余下列表作为候选交给 runGroup。并行上限限制同一时刻能启动多少项，候选数量并不等于实际同时运行数量。",
      "code": [
        "      const first = planned[next]!",
        "      const mode = pipeline.executionMode(first.exec).kind",
        "      const group = mode === 'parallel' ? planned.slice(next) : [first]",
        "      const outcome = await runGroup(",
        "        pipeline, settlement, maxParallelToolCalls ?? DEFAULT_MAX_PARALLEL_TOOL_CALLS, group, mode, signal,",
        "      )",
        "      next += outcome.consumed"
      ]
    },
    {
      "path": "packages/core/tools/src/batch.ts",
      "start": 190,
      "end": 194,
      "focus": 192,
      "h": "启动下一项之前再检查",
      "desc": "到后续候选真正准备启动时，框架再次判断它的模式。遇到独占项就先停住，不能让后面的并行读取绕过这次写入。下一组从尚未消费的位置继续。",
      "code": [
        "      const nextCall = group[nextToStart]!",
        "      if (nextToStart > 0 && mode === 'parallel'",
        "        && pipeline.executionMode(nextCall.exec).kind !== 'parallel') break",
        "      await startCall(nextToStart)",
        "      nextToStart++"
      ]
    }
  ],
  "lesson": "图中分组假设条件在执行期间不变、并行上限至少为三。实际实现是受限的滚动调度，分组图只表示哪些工作可以重叠，不表示实测时间。",
  "q": "三项读取都允许并发，最大并行数设为 2。最多能同时运行几项？",
  "options": [
    "3 项",
    "2 项"
  ],
  "why": "安全分类说明哪些调用允许重叠，上限进一步限制同一时刻运行的数量。",
  "bridge": "工具调度处理多项工作。模型请求本身遇到临时故障，又该如何重试？",
  "correct": 1,
  "keyPart": 2,
  "contrast": "后续候选需要独占时，当前并行组在它之前停止。"
},
{
  "title": "再试一次，应该等多久？",
  "intro": "假设一次模型请求临时失败，策略允许重试。几十个客户端一起立刻重发，服务可能更忙。先看重试预算，再看服务端有没有指定等待时长，最后才需要本地计算。",
  "examples": [
    [
      "本地退避",
      "初始等待 1 秒",
      "第 3 次重试",
      "指数得到 4 秒",
      "上限截到 3 秒"
    ],
    [
      "服务端建议",
      "同一次失败",
      "预算仍足够",
      "建议等待 2 秒",
      "直接采用 2 秒"
    ]
  ],
  "parts": [
    {
      "path": "packages/llm/llm-retry/src/index.ts",
      "start": 219,
      "end": 223,
      "focus": 221,
      "h": "先检查普通模式的次数限制",
      "desc": "从当前提供方和策略的历史中取出已经重试的次数。达到上限就把处理交给后续逻辑。这里的重试次数不包括最开始那次请求。",
      "code": [
        "    const previous = retryState[retryStateKey(provider, policyKey)]",
        "    const previousRetry = previous?.retry ?? 0",
        "    if (policy.mode === 'normal' && previousRetry >= policy.maxRetries) return next()",
        "    const retry = previousRetry + 1",
        "    const retryId = previous?.retryId ?? brandString<RetryId>(randomUUID())"
      ]
    },
    {
      "path": "packages/llm/llm-retry/src/index.ts",
      "start": 225,
      "end": 235,
      "focus": 232,
      "h": "判断服务端给出的等待时长",
      "desc": "建议值必须是有限的正数。若在上限内，就直接采用。普通模式下建议超过上限时，会转交其他处理逻辑，不能简单理解成一律等到上限就重试。",
      "code": [
        "    if (failure.providerRetryAfterMs !== undefined",
        "      && Number.isFinite(failure.providerRetryAfterMs)",
        "      && failure.providerRetryAfterMs > 0) {",
        "      if (failure.providerRetryAfterMs > policy.maxDelayMs) {",
        "        if (policy.mode === 'normal') return next()",
        "        delayMs = localDelay(policy, retry, random)",
        "      } else {",
        "        delayMs = failure.providerRetryAfterMs",
        "      }",
        "    } else {",
        "      delayMs = localDelay(policy, retry, random)"
      ]
    },
    {
      "path": "packages/llm/llm-retry/src/index.ts",
      "start": 60,
      "end": 65,
      "focus": 62,
      "h": "没有合适建议时计算本地延迟",
      "desc": "第几次重试减一作为指数。初始为一秒、抖动为零、上限为三秒时，前三次依次等一、二、三秒。抖动会随机调整结果，避免每个客户端同时醒来。",
      "code": [
        "function localDelay(config: ResolvedRetryPolicy, retry: number, random: () => number): number {",
        "  const exponent = Math.min(retry - 1, 1024)",
        "  const exponential = Math.min(config.initialDelayMs * 2 ** exponent, config.maxDelayMs)",
        "  const jitter = 1 - config.jitterRatio + 2 * config.jitterRatio * random()",
        "  return Math.min(exponential * jitter, config.maxDelayMs)",
        "}"
      ]
    }
  ],
  "lesson": "重试的是一次失败的模型请求。模型拿到新结果后决定换一个搜索词，属于后续决策，不能只凭网络请求次数把两者混为一谈。",
  "q": "普通模式下最多允许两次重试，历史中已经重试了两次。下一次失败时怎么办？",
  "options": [
    "交还后续逻辑",
    "再安排一次"
  ],
  "why": "第 221 行使用大于等于。达到预算就交还处理权，即使服务端给出很短的建议时间也一样。",
  "bridge": "等待之后可以再试，但工具一直不返回时，谁来通知它停下来？",
  "correct": 0,
  "keyPart": 1,
  "contrast": "有效且未超限的服务端建议优先于本地计算。"
},
{
  "title": "工具超时了，为什么界面没有立刻停止？",
  "intro": "一次读取远程文档的工具声明了时间预算。框架会传入一个可取消的信号。工具需要看到信号并收尾，所以时间到了和工作真正停止之间可能仍有间隔。",
  "examples": [
    [
      "工具有时限",
      "声明 5 秒预算",
      "派生截止信号",
      "本层计时器触发",
      "收尾后返回超时"
    ],
    [
      "未声明时限",
      "无工具预算",
      "沿用原调用",
      "不设置额外计时器",
      "仍可由上游取消"
    ]
  ],
  "parts": [
    {
      "path": "packages/guard/timeout-policy/src/index.ts",
      "start": 57,
      "end": 61,
      "focus": 59,
      "h": "先看工具定义有没有预算",
      "desc": "没有声明 timeoutMs 时，直接交给下一层。这只表示这个插件没有另设期限，外层取消、网络库自己的超时仍可能生效。",
      "code": [
        "    const timeoutMs = exec.definition?.timeoutMs",
        "    // A tool that declares no budget: no deadline, delegate unchanged.",
        "    if (timeoutMs === undefined) return next()",
        "",
        "    using d = deadline(exec.signal, timeoutMs, TOOL_TIMEOUT)"
      ]
    },
    {
      "path": "packages/guard/timeout-policy/src/index.ts",
      "start": 65,
      "end": 68,
      "focus": 66,
      "h": "把带期限的信号交给工具",
      "desc": "先保留原信号，再把带有本地期限的信号放入执行对象。await 等待下游结束，计时本身不会强行终止任意同步代码。",
      "code": [
        "    const upstream = exec.signal",
        "    exec.signal = d.signal",
        "    try {",
        "      const result = await next()"
      ]
    },
    {
      "path": "packages/guard/timeout-policy/src/index.ts",
      "start": 73,
      "end": 79,
      "focus": 78,
      "h": "区分本层超时与上游取消",
      "desc": "本层计时器触发时，把返回值转换为工具超时结果。退出时无论成功还是异常，都恢复原来的信号，避免后续监听者误把工具局部超时当成整项任务取消。",
      "code": [
        "      if (timeoutOf(d.signal, TOOL_TIMEOUT) !== undefined) {",
        "        return toolTimeoutResult(timeoutMs)",
        "      }",
        "      return result",
        "    } finally {",
        "      exec.signal = upstream",
        "    }"
      ]
    }
  ],
  "lesson": "要定位超时后仍然卡住的问题，可以分别记录期限触发、底层操作结束和结果返回三个时间点，找出等待真正发生在哪里。",
  "q": "工具没有声明超时时间，原来的取消信号如何处理？",
  "options": [
    "保留原信号",
    "屏蔽外部取消"
  ],
  "why": "当前插件不增加计时器，原调用方的取消机制仍在。",
  "bridge": "给当前操作设一个期限，与预约下周一再发起工作，有什么差别？",
  "correct": 0,
  "keyPart": 0,
  "contrast": "不设置额外时限时，原调用仍可被上游取消。"
},
{
  "title": "每周一查岗位，为什么建好任务还没有新结果？",
  "intro": "定时任务要保存三件事，执行什么、什么时候触发、交给哪个会话。注册成功只能说明有了一份预约。要判断本周是否真的查过，还要查触发和执行记录。",
  "examples": [
    [
      "回到当前会话",
      "每周一查岗位",
      "选择当前会话",
      "保存会话编号",
      "创建预约"
    ],
    [
      "使用新会话",
      "每周一查岗位",
      "选择新会话",
      "带入可用的创建配置",
      "创建预约"
    ]
  ],
  "parts": [
    {
      "path": "packages/schedule/tool-schedule/src/index.ts",
      "start": 336,
      "end": 345,
      "focus": 337,
      "h": "先决定工作送到哪",
      "desc": "this_session 分支直接记录现有会话编号。另一条路径准备创建参数，例如当前工作目录和角色预设。这些配置不等于复制旧对话。",
      "code": [
        "function targetFor(agent: Agent, target: typeof TARGET_CHOICES[number]): ScheduleTargetRequest {",
        "  if (target === 'this_session') return { kind: 'session', sessionId: agent.session.id }",
        "  const cwd = agent.session.header.cwd",
        "  const agentPreset = agent.ctx.get('agentPresets')?.composedPreset(agent.ctx)",
        "  return {",
        "    kind: target,",
        "    create: {",
        "      ...(cwd === undefined ? {} : { cwd }),",
        "      ...(agentPreset === undefined ? {} : { agentPreset }),",
        "    },"
      ]
    },
    {
      "path": "packages/schedule/tool-schedule/src/index.ts",
      "start": 388,
      "end": 392,
      "focus": 389,
      "h": "登记时间规则和任务内容",
      "desc": "title 方便人识别，prompt 才是要交给助手的内容，rrule 描述重复规则，target 给出目的地。创建工具把这些交给调度服务，当前工具并不执行岗位查询。",
      "code": [
        "    execute(args, exec) {",
        "      return runForCaller(exec, CREATE_ERRORS, agent => ctx.schedule.create({",
        "        title: args.title, prompt: args.prompt, timing: { kind: 'rrule', rrule: args.rrule }, target: targetFor(agent, args.target),",
        "      }, agent.session.id, exec.signal).then(modelTask))",
        "    },"
      ]
    },
    {
      "path": "packages/schedule/tool-schedule/src/index.ts",
      "start": 413,
      "end": 417,
      "focus": 413,
      "h": "查到的是预约列表",
      "desc": "列表查询可以按激活状态筛选、限制页大小和偏移。列表里出现一项预约，不能回答某次触发后检索到多少条有效岗位。",
      "code": [
        "      return runForCaller(exec, LIST_ERRORS, () => ctx.schedule.list({",
        "        ...(active === undefined ? {} : { active }),",
        "        ...(limit === undefined ? {} : { limit }),",
        "        ...(offset === undefined ? {} : { offset }),",
        "      }).then(page => ({ ...page, items: page.items.map(modelTask) })))"
      ]
    }
  ],
  "lesson": "实战中应分别展示预约、触发和产出。即使调度成功，搜索工具也可能因为权限问题没有返回内容。",
  "q": "定时任务列表里已找到周一的预约。现在能确认什么？",
  "options": [
    "周一已经查到岗位",
    "预约已经登记"
  ],
  "why": "这次返回的是调度任务。岗位记录来自后续触发的独立执行。",
  "bridge": "调度能力是怎样装进宿主的？从安装依赖和启用扩展的区别开始。",
  "correct": 1,
  "keyPart": 0,
  "contrast": "投递目标决定使用现有会话，还是准备新会话参数。"
},
{
  "title": "装上一个包，为什么工具列表没有变化？",
  "intro": "假设你给助手安装一个用于分析岗位描述的扩展。包管理器能把依赖放到磁盘，但宿主还需要知道哪些依赖要作为扩展启用。这里看插件管理器的一条配置更新路径。",
  "examples": [
    [
      "普通依赖",
      "安装一个包",
      "找不到扩展声明",
      "跳过加入清单",
      "仍是普通依赖"
    ],
    [
      "可用扩展",
      "安装一个包",
      "有扩展声明",
      "平台检查通过",
      "清单变化才写入"
    ]
  ],
  "parts": [
    {
      "path": "packages/boot/plugin-manager/src/operations.ts",
      "start": 106,
      "end": 112,
      "focus": 109,
      "h": "从新增依赖中查声明",
      "desc": "只检查新增依赖的元数据。未声明 dsh.bundle 的包可以作为普通依赖安装，插件管理器会提示并跳过把它当作配置层。",
      "code": [
        "  for (const name of dependencies) {",
        "    if (beforeDeps.has(name)) continue",
        "    const metadata = bundleManifest(name, dir, anchor)",
        "    if (metadata?.dsh?.bundle === undefined) {",
        "      options.onOutput?.(`dsh: warning: ${name} declares no dsh.bundle — installed as a plain dependency, not a profile layer\\n`, 'stderr')",
        "      continue",
        "    }"
      ]
    },
    {
      "path": "packages/boot/plugin-manager/src/operations.ts",
      "start": 113,
      "end": 122,
      "focus": 120,
      "h": "通过检查后再加入候选",
      "desc": "框架检查当前平台是否受支持，并读取补丁文件。未通过的平台会进入不支持列表。已经在候选列表里的名字无需重复添加。",
      "code": [
        "    try { assertBundlePlatform(metadata.dsh.bundle.platforms, process.platform) } catch (error) {",
        "      if (!(error instanceof UnsupportedBundlePlatformError)) throw error",
        "      unsupported.push(`${name}: ${error.message}`)",
        "      continue",
        "    }",
        "    for (const file of bundlePatchPaths(resolveBundleDir('dsh', name, anchor, dir), metadata.dsh.bundle)) loadOverlayPatches('dsh', file)",
        "    if (!bundles.includes(name)) {",
        "      bundles.push(name)",
        "    }",
        "  }"
      ]
    },
    {
      "path": "packages/boot/plugin-manager/src/operations.ts",
      "start": 123,
      "end": 127,
      "focus": 126,
      "h": "判断是否真的要落盘",
      "desc": "有不支持项时先返回。配置没有变化就省去写入。需要更新时，先把新的列表放进 profile，再调用 saveManifest。整个过程解决的是配置清单问题。",
      "code": [
        "  if (unsupported.length > 0) return unsupported",
        "  if (JSON.stringify(previous) === JSON.stringify(bundles)) return []",
        "  after.dsh = { ...after.dsh, profile: { ...after.dsh?.profile, bundles } }",
        "  await saveManifest(dir, after)",
        "  return []"
      ]
    }
  ],
  "lesson": "排查插件没有工具时可以依次查依赖、配置、运行时激活和工具注册。一个只负责监听事件的插件，即使成功启动也可能不提供任何工具。",
  "q": "一个新依赖没有声明 dsh.bundle，插件管理器会如何处理？",
  "options": [
    "加入扩展清单",
    "按普通依赖处理"
  ],
  "why": "第 109–111 行提示它是普通依赖，并继续检查下一个包。",
  "bridge": "如果能力由外部服务提供，怎样把它的工具接到本地工具清单里？",
  "correct": 1,
  "keyPart": 0,
  "contrast": "缺少扩展声明的包成为普通依赖，不进入扩展列表。"
},
{
  "title": "两个 MCP 服务都有 search，怎么知道调用哪一个？",
  "intro": "MCP 让宿主按统一协议发现和调用外部工具。假设招聘服务和文档服务都提供 search。模型需要看见能区分来源的名字，远端又只认识自己定义的原名。",
  "examples": [
    [
      "声明工具能力",
      "连接招聘服务",
      "刷新工具清单",
      "生成本地公开名",
      "调用时还原原名"
    ],
    [
      "未声明工具",
      "连接招聘服务",
      "检查服务能力",
      "使用空清单",
      "不发清单请求"
    ]
  ],
  "parts": [
    {
      "path": "packages/mcp/mcp-client/src/tools.ts",
      "start": 203,
      "end": 208,
      "focus": 205,
      "h": "先确认对端提供工具",
      "desc": "若没有 tools 能力声明，本次直接使用空列表。具备能力时才刷新工具列表。这个请求只问有哪些工具，没有传入「深圳岗位」这样的搜索参数。",
      "code": [
        "  const response = client.getServerCapabilities()?.tools === undefined",
        "    ? { tools: [] }",
        "    : await client.listTools(undefined, { cacheMode: 'refresh', signal: opts.signal })",
        "  const outputValidators = new AjvJsonSchemaValidator()",
        "  for (const tool of response.tools) {",
        "    const publicName = publicToolName(opts.serverName, tool.name)"
      ]
    },
    {
      "path": "packages/mcp/mcp-client/src/tools.ts",
      "start": 155,
      "end": 158,
      "focus": 156,
      "h": "为本地调用准备可区分的名字",
      "desc": "普通名称会拼上服务名。于是招聘服务的 search 和文档服务的 search 能在同一份清单里区分。此处只展示字符合法、长度在限制内的分支。",
      "code": [
        "export function publicToolName(serverName: string, rawName: string): string {",
        "  const joined = `mcp__${serverName}__${rawName}`",
        "  const normalized = joined.replace(INVALID_NAME_CHARS, '_')",
        "  if (normalized === joined && normalized.length <= MAX_PUBLIC_NAME_LENGTH) return normalized"
      ]
    },
    {
      "path": "packages/mcp/mcp-client/src/tools.ts",
      "start": 236,
      "end": 240,
      "focus": 237,
      "h": "真正发给服务时使用原名",
      "desc": "远端收到的是它最初提供的 tool.name 和实际参数。来源信息已由客户端连接确定，不能把本地拼出来的整个名字当成远端方法名。",
      "code": [
        "        result = await client.callTool(",
        "          { name: tool.name, arguments: args },",
        "          { signal: AbortSignal.any([execution.signal, opts.signal]),",
        "            timeout: opts.toolCallTimeoutMs, toolDefinition: callDefinition },",
        "        )"
      ]
    }
  ],
  "lesson": "查不到工具时先看能力声明和清单响应。已经选中工具却拿不到结果时，再查实际调用参数、取消状态和服务器回复。",
  "q": "在服务端看到 listTools 成功，但没有找到 callTool。能确认哪个动作？",
  "options": [
    "查询工具清单",
    "已经调用搜索"
  ],
  "why": "listTools 只是发现。真正调用需要看到对应的 callTool 和结果。",
  "bridge": "不同服务靠名字区分。不同智能体共同做一份工作时，靠什么区分职责？",
  "correct": 0,
  "keyPart": 0,
  "contrast": "未声明工具能力时，不会发送清单请求。"
},
{
  "title": "两个人都在工作，为什么筛选任务还没准备好？",
  "intro": "把岗位调研拆成 A 收集原文、B 筛选经验、C 检查重复。B 需要引用 A 的产物。团队任务为依赖和归属提供明确字段，避免只在聊天里约定一句「等他做完」。",
  "examples": [
    [
      "依赖前置任务",
      "创建筛选任务 B",
      "指定前置任务 A",
      "服务返回未就绪",
      "就绪列表不含 B"
    ],
    [
      "已准备好",
      "查询筛选任务 B",
      "服务标记已就绪",
      "按 ready 筛选",
      "就绪列表包含 B"
    ]
  ],
  "parts": [
    {
      "path": "packages/team/tool-agent-team/src/index.ts",
      "start": 152,
      "end": 158,
      "focus": 156,
      "h": "把依赖写进创建请求",
      "desc": "blocked_by 包含前置任务编号，提交给服务时转成 blockedBy。write_scopes 传递写入范围。这里能看到约束被传入，要进一步确认约束如何执行，还要读团队服务。",
      "code": [
        "      const caller = callingAgent(exec.agent, 'team_task_create')",
        "      const task = await ctx.agentTeams.createTask(caller, {",
        "        subject: args.subject,",
        "        description: args.description,",
        "        ...args.blocked_by === undefined ? {} : { blockedBy: args.blocked_by.map(brandString<TeamTaskId>) },",
        "        ...args.write_scopes === undefined ? {} : { writeScopes: args.write_scopes },",
        "      }, exec.signal)"
      ]
    },
    {
      "path": "packages/team/tool-agent-team/src/index.ts",
      "start": 192,
      "end": 199,
      "focus": 195,
      "h": "筛选时分清归属、状态与就绪",
      "desc": "有负责人和可开始是两件事。请求 ready 为真时，仅保留任务服务标为就绪的项目。先过滤再分页，因此不能从第一页没找到它就断定它不存在。",
      "code": [
        "      const filtered = ctx.agentTeams.listTasks(caller).filter(task =>",
        "        (args.status === undefined || task.status === args.status)",
        "        && (owner === undefined || task.ownerId === owner)",
        "        && (args.unowned === undefined || (task.ownerId === undefined) === args.unowned)",
        "        && (args.ready === undefined || task.ready === args.ready))",
        "      const page = filtered.slice(cursor, cursor + limit)",
        "      return {",
        "        tasks: page.map(withOwnerName),"
      ]
    },
    {
      "path": "packages/team/tool-agent-team/src/index.ts",
      "start": 244,
      "end": 252,
      "focus": 247,
      "h": "多人更新同一任务怎么办",
      "desc": "更新请求除了任务编号还传递 expectedRevision，即调用方读到的版本。服务有机会发现某人在旧版本上做修改。此处还看不到版本冲突最终怎样裁决。",
      "code": [
        "      const taskId = brandString<TeamTaskId>(args.task_id)",
        "      const task = await ctx.agentTeams.updateTask(caller, {",
        "        taskId,",
        "        expectedRevision: args.expected_revision,",
        "        action: args.action,",
        "        ...args.subject === undefined ? {} : { subject: args.subject },",
        "        ...args.description === undefined ? {} : { description: args.description },",
        "        ...args.blocked_by === undefined ? {} : { blockedBy: args.blocked_by.map(brandString<TeamTaskId>) },",
        "        ...args.write_scopes === undefined ? {} : { writeScopes: args.write_scopes },"
      ]
    }
  ],
  "lesson": "案例假设服务已经给出了 ready 状态。筛选代码消费现成状态，没有在这一行根据前置任务重新推算。",
  "q": "某个任务有负责人，但 ready 是 false。只查询 ready 为真的列表会返回它吗？",
  "options": [
    "会",
    "不会"
  ],
  "why": "负责人、就绪状态和分页是独立条件。先检查这些条件，再定位任务是否丢失。",
  "bridge": "最后回到应用入口。用户发来的话怎么进入框架，变成上述一连串处理？",
  "correct": 1,
  "keyPart": 1,
  "contrast": "这里按服务给出的就绪状态过滤，负责人不决定就绪状态。"
},
{
  "title": "同一个 SDK 输入框，为什么有时执行命令，有时向模型提问？",
  "intro": "你在应用里输入「查深圳的 AI 应用岗位」，或者输入一个当前配置支持的 /plan 命令。两次都是文字，但服务端会先识别控制命令。这里跟踪 SDK 服务端查询处理，假设是可识别的一段纯文本。",
  "examples": [
    [
      "普通问题",
      "查深圳 AI 岗位",
      "没有斜杠前缀",
      "未命中命令",
      "交给 prompt"
    ],
    [
      "已注册命令",
      "/plan",
      "识别命令名",
      "匹配支持的命令",
      "交给命令执行器"
    ]
  ],
  "parts": [
    {
      "path": "packages/sdk/server/src/server.ts",
      "start": 401,
      "end": 405,
      "focus": 404,
      "h": "先拿到当前会话支持的命令",
      "desc": "查询处理取到会话后，用当前智能体的命令清单识别文本。这说明同一串字符放到不同配置下，结果未必完全一样。",
      "code": [
        "        const rec = await this.getOrCreateSession(params.sessionId)",
        "        this.lifetime.signal.throwIfAborted()",
        "        this.assertLiveAgent(rec, params.sessionId)",
        "        const line = queryCommand(text.text, commands.list(rec.handle.agent))",
        "        if (line !== undefined) {"
      ]
    },
    {
      "path": "packages/sdk/server/src/query-input.ts",
      "start": 14,
      "end": 26,
      "focus": 19,
      "h": "剥出命令名，再核对是否可用",
      "desc": "去掉两端空格后检查斜杠，再按空白分出名称和参数。名称要能在清单里解析，还得符合下方对内置命令的条件。拼错命令不会仅凭一个斜杠就获得命令执行权。",
      "code": [
        "export function queryCommand(text: string, commands: readonly CommandDescriptor[]): string | undefined {",
        "  const trimmed = text.trim()",
        "  if (!trimmed.startsWith('/')) return undefined",
        "  const separator = trimmed.search(/\\s/u)",
        "  const name = separator === -1 ? trimmed.slice(1) : trimmed.slice(1, separator)",
        "  const descriptor = resolveCommand(name, commands)",
        "  if (descriptor === undefined) return undefined",
        "  const builtin = builtinCommandName(descriptor)",
        "  const rawInput = separator === -1 ? '' : trimmed.slice(separator).replace(/^[^\\S \\t\\r\\n]/u, ' ')",
        "  if (builtin === 'compact' && separator === -1) return `/${descriptor.name}`",
        "  if (builtin === 'permission' && separator !== -1) return `/${descriptor.name}${rawInput}`",
        "  if (builtin === 'plan' || builtin === 'goal') return `/${descriptor.name}${rawInput}`",
        "  return undefined"
      ]
    },
    {
      "path": "packages/sdk/server/src/server.ts",
      "start": 411,
      "end": 421,
      "focus": 412,
      "h": "命中后交给命令执行器",
      "desc": "命令执行器收到智能体、命令行和相关图片。这里等待的是命令执行结果。如果该配置无法提供对应执行对象，会明确报错。",
      "code": [
        "          try {",
        "            const task = this.queryInvocation.run(activity, () => commands.execute(rec.handle.agent, line, images.map(image => ({",
        "              type: 'image', data: image.data, mediaType: image.mimeType,",
        "              ...image.name === undefined ? {} : { name: image.name },",
        "            })), this.lifetime.signal))",
        "            this.commandTasks.add(task)",
        "            try {",
        "              const execution = await task",
        "              if (execution === undefined) throw new Error('The selected command is unavailable in this SDK profile')",
        "              activity.accept(execution)",
        "              return { kind: 'command', execution }"
      ]
    },
    {
      "path": "packages/sdk/server/src/server.ts",
      "start": 432,
      "end": 437,
      "focus": 432,
      "h": "普通问题走提示入口",
      "desc": "命令分支没有接管时，调用 prompt，继续携带会话编号与内容块。返回的 receipt 是这次提交的回执，后续模型回复和工具结果需要跟踪运行事件。",
      "code": [
        "    const receipt = await this.prompt({",
        "      sessionId: params.sessionId,",
        "      contentBlocks: params.contentBlocks,",
        "      ...params.timeZone === undefined ? {} : { timeZone: params.timeZone },",
        "    })",
        "    return { kind: 'prompt', ...receipt }"
      ]
    }
  ],
  "lesson": "这也说明了集成 SDK 的学习价值。可以控制同一会话的输入与配置，把请求、调用和结果关联起来，再验证你改动的是哪一环。这里没有真的请求模型。",
  "q": "只有 plan 命令已注册，用户输入 /unknown。这个例子会进入哪一条路径？",
  "options": [
    "普通提示入口",
    "命令执行器"
  ],
  "why": "前缀只是第一关。还要成功解析到已配置的命令，并满足参数形式。",
  "bridge": "回到岗位实验，区分提交回执、模型指令、实际执行和最终结果。",
  "correct": 0,
  "keyPart": 1,
  "contrast": "斜杠只是入口，命令名还要能从清单里解析出来。"
}
];
