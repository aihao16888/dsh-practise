# R02 · 一节课如何引出下一节课

[项目首页](../README.md) · [R01 仓库与版本证据](learn-claude-code-repository.md) · [第一课试教方案](#pilot)

**最值得借鉴的办法**　先让读者用现有程序完成一件小事，再给一个旧程序处理不了的新要求。例如，第一课已经能通过 Shell 读文件，第二课为何还要专用读取工具？先让读者试着给“读取”单独设权限，再引出可识别的工具名、参数和分发点。此时第三课的权限检查有了具体落点。

**取样和边界**　2026-12-23 对照 [Learn Claude Code 中文站](https://learn.shareai.run/zh/s01/) 20 节公开课程文本与[仓库固定版本 448c75bb](https://github.com/shareAI-lab/learn-claude-code/tree/448c75bb596917ad196cc1fb7558f459c5c50fdd) 的 17 节中文讲义、代码索引和场景数据。检查每页的动机、实现片段、练习与前后衔接。以下实验是为我们设计的迁移练习，不代表已实际操作 20 个网站模拟器或运行 17 份真实模型示例。课程中的机制归于教学实现，迁移至 DSH 要另查官方源码。

## 1. 先分清四种变化

- **同题演进**　s01–s09 主题大体对应，细节依然会变。第一课的分支反例见 [R01 实验 B](learn-claude-code-repository.md#experiments)。
- **拆入其他课**　在线 s10、s11 没有同名独立目录。当前 s15 可定位到[系统提示拼装](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/code.py#L848-L888)和[失败重试](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/code.py#L2253-L2286)，不代表完整保留原课。在线 s15–s18 的主要机制集中到[当前团队课](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md)。
- **主题移位**　在线 s12–s14 对应仓库 s10–s12，在线 s19 对应 s14。在线 s20 与 s15 都把多个机制放回一次执行，但范围不同。
- **另增问题**　仓库 s16 和 s17 讨论可恢复的工作流和目标判断。线上 s17 讨论队友主动领取工作，两者的“自主”发生在不同环节。

## 2. 逐课对照

左侧第一个链接指向线上讲义，第二个链接指向当前固定版本的仓库讲义。表中问题和机制归纳自线上课程。末列是建议的课堂练习和过渡，需在独立示例中验证，尤其涉及文件操作和外部服务时使用模拟数据。

### 工具与执行

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s01 Agent Loop](https://learn.shareai.run/zh/s01/) · [s01](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s01_agent_loop/README.zh.md) | 模型写出命令后，谁去执行并把输出交回来？ | 在一次调用外加循环，按工具请求执行，带着对应结果再问。 | 保留相同的文字，只切换是否附带指令。读者能指出实际调用次数；再追问有五种工具怎么选。 |
| [s02 Tool Use](https://learn.shareai.run/zh/s02/) · [s02](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s02_tool_use/README.zh.md) | 只有一个工具时，所有任务都要翻译成命令。 | 新增工具描述和按名称选处理函数的表，保留循环。 | 给出“读文件”，让学员定位声明和处理函数。只登记名字能运行吗？有了能力，接着要限制权限。 |
| [s03 Permission](https://learn.shareai.run/zh/s03/) · [s03](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s03_permission/README.zh.md) | 模型选中了工具，是否就有权执行？ | 执行前依次判断禁止规则、需询问的条件与用户决定。 | 在模拟目录对比只读与被拒绝动作。即使收到拒绝结果，工具函数也可能一次都没进。再加审计会改几处？ |
| [s04 Hooks](https://learn.shareai.run/zh/s04/) · [s04](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s04_hooks/README.zh.md) | 权限、审计、提醒全挤在循环里，怎样分别扩展？ | 在调用前后触发注册的处理器，权限检查可移到调用前。 | 对同一个读取动作启用或禁用日志钩子，解释哪一步变化。能监控一次操作，怎样跟住一项长任务？ |

### 计划、委派与上下文

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s05 TodoWrite](https://learn.shareai.run/zh/s05/) · [s05](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s05_todo_write/README.zh.md) | 如何发现模型已经忘了第三个子任务？ | 显式维护待办状态，用计数器触发更新提醒。 | 给三步任务，故意跳过第二步。区分清单写成完成和任务真完成。下一步把调查委派出去。 |
| [s06 Subagent](https://learn.shareai.run/zh/s06/) · [s06](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s06_subagent/README.zh.md) | 大范围调查会不会塞满主对话？ | 子任务另开消息列表，完成后向父级交付结论。 | 在子工具输出中放唯一标记，最后报告省略它，检查父级能否引用。接着考虑专业资料何时加载。 |
| [s07 Skills](https://learn.shareai.run/zh/s07/) · [s07](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s07_skill_loading/README.zh.md) | 为何不用每次把所有操作手册都发给模型？ | 先提供名称与摘要，选中后加载正文。 | 对比目录、加载结果、下一次消息三个位置，找正文首次出现的地方。加载后历史仍会不断增长。 |
| [s08 Context Compact](https://learn.shareai.run/zh/s08/) · [s08](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s08_context_compact/README.zh.md) | 历史太长，删掉什么对任务损害最小？ | 组合大结果归档、裁剪、旧结果占位、摘要。保留调用与结果的配对。 | 给一条岗位限定词，预测每步后还能否直接引用。原文能从文件取回和已经在当前消息中有何区别？ |
| [s09 Memory](https://learn.shareai.run/zh/s09/) · [s09](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s09_memory/README.zh.md) | 哪条信息值得带到下个会话？ | 持久记录、索引、选择性读回，把可复用事实与当前历史分开。 | 保存偏好后开新会话，区分写入、选中、加载。接着追踪这些资料怎样进本次请求。 |

### 动态请求和恢复

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s10 System Prompt](https://learn.shareai.run/zh/s10/) · 部分见 [s15](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/README.zh.md) | 工具、技能、记忆会变，提示词如何反映当前环境？ | 按条件拼装不同段落并缓存，在相关输入变化时更新。 | 只改变一份记忆，比较拼装段落和缓存记录。找出哪个输入令内容改变。接着处理请求失败。 |
| [s11 Error Recovery](https://learn.shareai.run/zh/s11/) · 部分见 [s15](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/README.zh.md) | 截断、上下文过长和限流都可以原样重试吗？ | 按错误类型选择扩大输出预算、压缩、退避等处理，并限制次数。 | 用三份预置失败响应选恢复动作。解释何时让出控制权。任务跨多次尝试时，进度应保存在哪里？ |

### 任务状态、后台与调度

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s12 Task System](https://learn.shareai.run/zh/s12/) · [s10](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s10_task_system/README.zh.md) | 一份待办清单怎么表示“测试通过后才能发布”？ | 给任务持久标识和依赖，依据前置状态决定可否领取。 | 创建三项依赖。先尝试领取最后一项，再完成前置项。能领取与已经完成如何区分？慢工作又该怎样处理？ |
| [s13 Background Tasks](https://learn.shareai.run/zh/s13/) · [s11](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s11_background_tasks/README.zh.md) | 等待慢任务时，主循环还可以做什么？ | 先返回受理信息，让后台工作，稍后把完成通知送回对话。 | 切换成功和失败通知。指出哪一条只能证明已受理。接下来把启动条件从用户输入换成时间。 |
| [s14 Cron Scheduler](https://learn.shareai.run/zh/s14/) · [s12](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s12_cron_scheduler/README.zh.md) | 没人继续发消息，谁在约定时间唤起任务？ | 调度器匹配时间，触发记录入队，消费者在合适时机交付。 | 模拟到点时 Agent 正忙，区分触发时间和实际处理时间。多个持续工作的执行者如何协作？ |

### 团队协作与隔离

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s15 Agent Teams](https://learn.shareai.run/zh/s15/) · 并入 [s13](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md) | 持续在线的队友与一次性子任务有何区别？ | 保留成员身份、各自消息历史和收件箱，支持后续交互。 | 向同一成员分两次发任务，指出上一轮状态在哪里。若两人同时申请审批，如何配对回复？ |
| [s16 Team Protocols](https://learn.shareai.run/zh/s16/) · 并入 [s13](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md) | 两条审批同时在等，哪一条获准了？ | 类型化请求与回复，用请求编号和状态关联。 | 故意把回复顺序颠倒，再送入错误类型。只有匹配的请求才改变。队友怎么自己发现下一项工作？ |
| [s17 Autonomous Agents](https://learn.shareai.run/zh/s17/) · 并入 [s13](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md) | 空闲队友如何避免重复领取同一任务？ | 空闲时查看未分配任务，过滤依赖并尝试领取。 | 同时给两人同一候选，要求拿出最终归属记录。再问两项合法任务若改同一文件怎么办。 |
| [s18 Worktree Isolation](https://learn.shareai.run/zh/s18/) · 并入 [s13](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md) | 任务不重复，文件为何还会相互覆盖？ | 为任务绑定工作目录，执行时解析实际目录。 | 让两个任务读同名文件，比较工作目录和结果。目录隔离不能推出进程权限隔离。外部能力又怎样接入？ |

### 外部工具与综合回合

| 线上课与当前仓库落点 | 前一版为什么不够 | 这一课改变了什么 | 建议的验证与衔接 |
|---|---|---|---|
| [s19 MCP Tools](https://learn.shareai.run/zh/s19/) · [s14](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s14_mcp_plugin/README.zh.md) | 如何让新接入的服务出现在下一次工具选择中？ | 发现、命名并合并外部工具，用统一入口调用。在线示例使用模拟服务。 | 对比连接前后的工具清单和处理记录。能否由模拟成功推断真实连接成功？最后把这些机制组装起来。 |
| [s20 Comprehensive Agent Turn](https://learn.shareai.run/zh/s20/) · 近似 [s15](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/README.zh.md) | 一次任务同时用到权限、工具、上下文时，先看哪里？ | 回到主循环，按输入、请求前、执行前后和结果返回定位组件。 | 从一条缺结果的任务逆查第一处差异。若每次都要执行相同审查步骤，能否改用显式工作流？ |

### 当前仓库另增的两个问题

| 当前课 | 为什么要单讲 | 实现与可验证的判断 |
|---|---|---|
| [s16 工作流](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s16_workflow_runtime/README.zh.md) | 同一份审查每次要按固定步骤做。让模型每次从头规划，执行中断后哪些步骤可以复用？ | [工作流入口与宿主接入](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s16_workflow_runtime/code.py#L766-L830)配合调用记录保存结果。给定同一运行编号，先原样恢复，再只改一项参数。检查哪个调用复用了旧结果，哪个需要重新执行 |
| [s17 目标循环](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s17_goal_loop/README.zh.md) | 模型停止说话时，目标是否已经达到？如果永远达不到，谁把控制权交还用户？ | [回合后判断](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s17_goal_loop/code.py#L360-L429)依据状态和完成条件决定是否继续。把“找到符合条件的社招岗位”与“已用完尝试次数”分开显示，不能把次数耗尽标为成功 |

## 3. 三处最容易把读者教错的地方

**目录顺序、执行顺序和依赖顺序要分别画。** 下面是阅读时应回看的内容。箭头表示理解关联，不表示这段代码一定导入另一个目录。

```mermaid
flowchart TD
    A["s01 执行循环"] --> B["s02 工具分发"]
    B --> C["s03 权限"]
    C --> D["s04 钩子"]
    D --> E["s14 外部工具"]
    A --> F["s05 个人清单"]
    F --> G["s10 任务依赖"]
    G --> H["s13 团队认领"]
    I["s07 按需加载"] --> J["s09 记忆召回"]
    K["s08 当前上下文"] --> J
    E --> L["s15 综合执行"]
    H --> L
    J --> L
    L --> M["s16 工作流"]
    A --> N["s17 停止与完成"]
    style L fill:#ffedce,stroke:#d68b20
```

1. **上一章未必是代码基础。** 当前[外部工具课](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s14_mcp_plugin/README.zh.md)从 s04 的分发与钩子出发。若只展示 s13 到 s14 的删减，会误导读者以为接入 MCP 必须移除团队能力。页内分别给出“上一课”和“本例基于哪段代码”。
2. **小节标题未必是执行顺序。** [在线压缩课](https://learn.shareai.run/zh/s08/)先介绍裁剪，再介绍占位和大结果处理；组装循环时却先处理大结果。[当前实现](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s08_context_compact/code.py#L516-L547)在预算检查后根据条件进入后续处理。练习分别喂入一条超长输出和许多短消息，请学员指出哪一步先改变数据。图应跟随实际分支。
3. **有结果不代表有外部证据。** [在线 MCP 课](https://learn.shareai.run/zh/s19/)和当前 s14 使用进程内模拟服务。学员能看到工具发现和分发，不足以证明外部进程启动或远程服务收到了请求。我们已有[实战记录说明](job-research-agent.md#mechanism)，页面也应分开标记示例、SDK 观测和实际网络请求。

<a id="pilot"></a>

## 4. 第一课试教方案 · 同一句承诺，下一步一样吗？

**入口问题**　两次模型都说“我会继续搜索”。哪一次真的发起了工具调用？先让读者猜，暂时收起架构图、方法名和请求编号。只有当答案需要依据时才打开相应材料。

| 揭开顺序 | 页面只增加什么 | 读者应能做出的判断 |
|---|---|---|
| 1. 只看文字 | 两条相同回复和“证据不足”选项 | 仅凭自然语言不能判断工具是否被请求 |
| 2. 看回复内容 | 左边只有文字，右边多一条结构化搜索指令。固定其余教学条件 | 右边请求了工具。此刻还不能证明执行成功 |
| 3. 看执行许可 | 让同一指令分别通过或被拒绝，显示函数入口计数与错误内容 | 被拒绝时也可能产生反馈。能解释为什么有结果但没有执行 |
| 4. 看下一次请求 | 允许执行，给返回值一段短标记；对照会话记录和下一次出站内容 | 要判断模型输入是否带上结果，得找到对应请求。缺少出站记录时保留未知 |

前两步讲一个核心问题。第三步作为权限课预告，第四步作为会话课预告，首次学习不强迫读者一次展开所有细节。

**源码和实战怎样接上。** 读者在第二步追问“程序怎么识别指令”时，跳到 [DSH 处理响应的分支](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L566-L579)。正常响应下先统计工具调用块，批次返回后再判断是否完成。这里并不能决定整个会话结束。到第四步才进入[结果如何成为下一条消息](product-design.md#reader)，再回看岗位案例。演示时保留“只改一个条件”的推演，与现有改变两项条件的回放分开。

**离开页面前换题。** 给出“已读取文档”的文字和一条被权限拒绝的工具结果。让学员回答文件是否读到、哪条记录支持判断、若要证明原文进入下一次请求还缺什么。答出“被拒绝，不能据此宣称读取成功，需要同次调用的成功结果和对应出站内容”才通过。将失败解释成“文件为空”或把承诺当执行，都需要回到相应分支。

## 5. 给下一阶段的输入

下一步针对上述四个状态制作一份可点击的样例，比较先预测与先展示全图的体验。记录首次独立答对的步骤、回查了哪个证据、换题时是否仍误判。无需给每节课复制一套三栏实验台。等 DSH 官方机制核查完成后，再决定插件装配、会话和上下文各自需要多少课。
