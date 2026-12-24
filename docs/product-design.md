# Learn DeepSeek Harness 产品设计

[项目首页](../README.md) · [横向研究](#comparison) · [九组实验问题](#topics) · [工作台](#workbench) · [交付顺序](#delivery) · [技术设计](technical-design.md)

## 全站框架

**学习目标**　读者能沿连线指出谁发起调用、传了什么、在哪里判断、结果交回谁。每一个判断都能回到固定版本的源码核对。理论站独立运行，不依赖 SDK、密钥、岗位案例或历史记录。

| 页面 | 首先看什么 | 接下来能做什么 |
|---|---|---|
| 首页 | 框架总图中 SDK 服务、轮次控制、工具服务、结果消息和会话存储的关系 | 点模块直达专题，或进入学习路径。下方五组入口定位到对应目录区段 |
| 学习路径 | 五组二十课，序号给出建议阅读顺序 | 点击组名从该组第一篇读起，或直接选课。机制对照和架构层都在目录下方 |
| 专题 | 一个问题和一张可切换条件的时序图 | 选箭头看这一行的作用，点文件行号定位讲义选段。篇末只放相邻篇目 |

**图的读法**　每一列代表一个参与者，从上往下读。实线表示调用或传递，虚线表示返回，折回自身的箭头可以表示本地判断或状态更新。播放按源码路径逐步高亮。横向距离表示跨越哪些模块，播放间隔不代表真实耗时。

**两个检查点**

- s02「工具调用」先定位批量入口 `tools.execute`，再看单个实现 `tool.execute`。准备阶段有拒绝记录时，管线在第 267 行返回，不会到第 394 行。
- s10「消息派生」从请求组装的第 710 行追踪 `deriveMessages()`。选「空助手消息」后，转换函数返回空值，跳过第 590 行的写入，第 592 行仍然推进游标。由此能解释为什么处理的记录数可以大于新增的消息数。

**内容与证据**　[目录](../frontend/learn/topics.js)和[讲义](../frontend/learn/lessons.js)提供专题和源码节选。[分支定义](../frontend/learn/experiments.js)记录每条连线的起点、终点、动作、源码行和解释，20 课共 58 条可选路径。[图形](../frontend/learn/diagrams.js)和[阅读页面](../frontend/learn/site.js)据此生成内联 SVG 和行号导航。路径依据 DeepSeek Harness `694d7922` 的选段人工整理，省略无关中间步骤。涉及并发、过滤等问题时，用第二张图说明重叠时间或数据形状的变化。

**验收**　运行 `node --test tests/navigation.test.mjs` 检查入口、翻篇、连线端点、源码行及导出内容。浏览器中从目录打开每一课，确认图在源码前出现，切换分支能改变调用或返回。导出的单文件在禁用脚本时仍应能翻阅目录、默认图与源码。

下表列出每课的代表性位置。下文 T1–T9 属于独立工作台的实验问题，和理论站的 s01–s20 分开编号。跨框架的证据比较见[横向研究](#comparison)。

<details>
<summary>查看所有专题的代表性代码位置与操作说明</summary>

| 专题 | 操作 | DeepSeek Harness 固定版本 694d7922 | 这一步做了什么 |
|---|---|---|---|
| s01 智能体循环 | 响应分支 | [core/agent-loop/src/agent.ts L568](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L568) | 只提取类型为 tool-call 的内容块。没有指令就结束这一步，有指令才交给工具服务。 |
| s02 工具调用 | 工具执行 | [core/tools/src/pipeline.ts L394](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L394) | 工具服务先查找定义，再用保存好的定义执行。准备阶段如果拒绝，调用会在进入函数前结束。 |
| s03 调用限制 | 提前返回 | [core/tools/src/pipeline.ts L267](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L267) | 这里看执行前的一条拒绝路径。假设没有取消，拒绝原因会被包装成错误结果，调用提前返回。 |
| s04 结果回写 | 关联结果 | [core/tools/src/batch.ts L258](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L258) | 写回会话时沿用原始调用的编号。即使第二个搜索先结束，它的结果也能与自己的问题配对。 |
| s05 待办清单 | 清单校验 | [todo/tool-todo/src/index.ts L130](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L130) | 逐条去掉首尾空白，再用集合查重。重复的内容会导致参数错误，避免任务数量虚增。 |
| s06 计划模式 | 步骤边界 | [plan/plan-mode/src/index.ts L241](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L241) | 先等待已有的步骤检查。若已拒绝或取消，就沿用原决定。通过检查后才读取当前会话的模式变化。 |
| s07 技能加载 | 按需加载 | [skill/tool-skill/src/index.ts L179](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/skill/tool-skill/src/index.ts#L179) | 技能摘要可见也要检查是否允许模型调用。未通过时抛出错误，后面的详情读取不会发生。 |
| s08 子智能体 | 子任务启动 | [subagent/tool-subagent/src/index.ts L356](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L356) | 调用方把任务、提供方和取消信号交给子智能体服务。这里指定向父级交付，实际交付还要等任务执行。 |
| s09 会话记录 | 追加事件 | [core/session-store/src/index.ts L490](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L490) | 先追加到内存日志，再交给数据对象，之后才调用这组会话观察者。这里不能单独证明数据已经落盘。 |
| s10 可见消息 | 提取消息 | [core/session-store/src/index.ts L590](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L590) | deriveMessages 的意思是从会话整理出消息。它按当前可见记录的位置读取，转换结果有值才追加。正常追加时沿用已处理部分，历史被替换时先清缓存。 |
| s11 系统提示 | 组织指令 | [core/system-prompt/src/index.ts L355](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L355) | 先过滤已停用的段落，按需替换变量，再去除空白和空段，用空行连接剩余内容。 |
| s12 上下文压缩 | 检查摘要 | [compaction/compaction-basic/src/summarizer.ts L146](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L146) | 先检查模型结束状态，再抽取摘要文字。没有非空文本就抛错，避免把空白当作有效摘要。 |
| s13 并发调度 | 并发分类 | [core/tools/src/pipeline.ts L174](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L174) | 框架把这次的实际参数交给工具判断。没有安全判定函数、抛错或未明确返回真，都按独占处理。 |
| s14 请求重试 | 计算延迟 | [llm/llm-retry/src/index.ts L62](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/llm/llm-retry/src/index.ts#L62) | 本地延迟随重试次数增长，再加入随机扰动，并受最大等待时间限制。这里只算时间，不决定错误是否可以重试。 |
| s15 超时控制 | 设置期限 | [guard/timeout-policy/src/index.ts L59](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/guard/timeout-policy/src/index.ts#L59) | 先读工具定义。未声明预算时，这个策略直接放行。声明了预算才从原信号派生带时限的信号。 |
| s16 定时任务 | 登记任务 | [schedule/tool-schedule/src/index.ts L389](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/schedule/tool-schedule/src/index.ts#L389) | 创建工具把标题、提示词、时间规则和目标交给调度服务。创建记录成功只说明任务已登记。 |
| s17 插件管理 | 保存配置 | [boot/plugin-manager/src/operations.ts L124](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L124) | 先检查不支持的内容，再比较前后清单。内容相同时提前返回，变化时才保存。写入配置与运行时启用是两步。 |
| s18 外部工具 | 发现工具 | [mcp/mcp-client/src/tools.ts L203](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L203) | 先检查服务端能力声明。工具能力缺失时使用空清单，存在时才向服务端刷新列表。 |
| s19 团队协作 | 登记依赖 | [team/tool-agent-team/src/index.ts L156](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/team/tool-agent-team/src/index.ts#L156) | 创建团队任务时可以传入前置任务编号和写入范围。这里能确认依赖关系已传给服务，是否阻止领取还要看服务判断。 |
| s20 SDK 入口 | 识别命令 | [sdk/server/src/query-input.ts L16](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/query-input.ts#L16) | SDK 服务端先去掉首尾空格，再检查斜杠。普通文本直接退出命令识别，带斜杠的输入才继续查命令定义。 |

</details>

<a id="reader"></a>

## 两条主线怎样衔接

**源码研读**面向框架机制。读者先提出预测，改变一个输入，观察源码条件和调用关系如何变化。专题页加载固定版本源码节选，无需岗位数据、密钥或运行历史。**Agent 实战**面向通过 SDK 创建、配置、运行和改进独立 Agent。现有深圳岗位搜索案例用于核对真实执行，后续以可复现的对照检验优化效果。

### 独立工作台中的 Agent Loop 与工具调用

专题按代码承担的职责归类。一个节点只有一个归属，读者可以沿着调用关系跨专题跳转。旧实验台从组装请求开始。

| 专题 | 归属节点 | 学完应当能回答 |
|---|---|---|
| 请求组装 | 组装请求 | 日志怎样变成消息，为什么工具结果和工具声明放在不同字段？ |
| 模型调用与响应 | 调用模型、响应分支 | 回复怎样从片段拼成消息，什么条件会触发工具调用？ |
| 工具执行 | 分派工具、查找定义、执行工具、写入会话 | 为什么存在工具定义仍可能被拒绝？谁负责把结果和调用配对？ |
| 循环控制 | 批次返回、循环判断 | 工具成功、步骤完成、整轮退出分别由什么条件决定？ |

**每个节点的学习要求**　先用可识别的输入和结果解释用途。中间带下划线的代码行可进入实现，右侧用短标题分段讲清条件、数据变化和后果。自测要让读者预测改变一个条件的结果，答完可以跳到判断依据。只显示方法名和箭头不满足这项要求。桌面三栏联动，小屏幕切换架构、源码、解析。

#### 例题 · 为什么 5 条日志只生成 3 条消息？

同一段搜索过程有步骤开始、用户提问、助手请求搜索、工具启动、工具返回五个事件。助手消息已经包含调用指令。步骤开始和启动事件用于回看执行，不额外生成对话消息。给模型整理的这三条消息分别来自用户、助手和工具。

| 跟读入口 | 观察什么 |
|---|---|
| [组装请求](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L725) | 第 710 行调用会话方法。719 行传入消息，720 行另取工具声明历史，721 行按需加入本次工具定义 |
| [整理对话](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L598) | 按可见编号表取日志。尾部追加可复用缓存。返回新数组，旧请求不会随之后的追加增长 |
| [转换单条事件](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session/src/surface.ts#L120-L151) | 使用已有的改写版本，或按类型提取内容。空的助手消息可占据可见位置，却不进入数组 |
| [替换与缓存](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/surface.ts#L246-L261) | 摘要替换原文时，日志变成 6 条，可见消息仍有 3 条。内容版本变化使旧缓存失效 |

**复核方法**　在已安装观察版的环境执行 `node --test tests/*.test.mjs`。[示例测试](../tests/source.test.mjs)用内存会话直接调用锁定版本的 Session，核对三个阶段的日志类型、可见编号、返回消息、旧数组和空消息。未安装时跳过依赖官方包的用例。页面展示精简教学数据，缓存处理量按源码推演，不等同于在实际岗位场景测得的数据。

**证据边界**　第一节默认正常执行，也可在查找定义时推演明确拒绝的情况。图只展示主要路径，未完整模拟中止、异常恢复、重试等逻辑。继续准备仍可能在下一步被拒绝。实测值只出现在「Agent 实战」。常规条件指向第 3 步，附带调用后的请求组装可跳到第 4 步核对新增结果。没有匹配记录时只提供标准案例。下文文件读取示例与九个专题属于原型和后续范围。

<a id="comparison"></a>

## 横向研究 · 同一件事，两套系统怎么做？

把对照放进相关课程。先让学员判断同一份材料，再看 Claude Code 的公开行为和 DeepSeek Harness（DSH）的对应实现。每次比较都要解释一个设计取舍，给出一条能改变判断的证据，并说明它会怎样影响自己写的 Agent。

**材料分层**　[Learn Claude Code](https://learn.shareai.run/zh/s01/) 用来研究怎样教，教学代码只说明该课的简化方案。Claude Code 以官方文档和可复现实验为准，DSH 源码固定在 `694d7922`。公开行为相似，内部实现仍可能不同。以下是文档与源码对读，未在两个产品上做成对实测。

### T4、T5、T9 · 有工具结果，工具就执行过了吗？

假设用户要求读取岗位文件，两次运行都出现工具结果，一次被策略拦截，另一次读取了空文件。只看到“没有找到岗位”，怎样分清两次运行？

| 对照 | 能找到什么证据 |
|---|---|
| 教学起点 | [第一课](https://learn.shareai.run/zh/s01/)先运行命令再追加结果。沿这条成功路径学习，很容易把“有结果”和“执行过”画上等号。 |
| Claude Code | [官方钩子说明](https://code.claude.com/docs/en/hooks#pretooluse)允许在执行前拒绝调用。看到明确的拒绝决定，可以解释为什么没有读取文件。单独缺少一条执行后记录，仍可能是观测不全。 |
| DSH | [执行前检查](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L313-L344)中拒绝分支可直接生成错误结果，只有放行后才有机会进入[工具函数](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L386-L395)。启用日志时，[批次提交](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L252-L266)也能把错误写成 `tool/result`。 |

**为什么这样设计？** 拒绝操作后，调用方仍需要知道请求为何没有完成。把拒绝反馈和工具实际执行分开，既能阻止操作，也能让后续步骤解释失败。岗位 Agent 若把拒绝当成零条招聘，就会把访问问题误报成市场信息。

**课堂验证**　先隐藏结果正文，让学员预测。再揭开拒绝原因和工具入口记录。若只有结果条数而没有状态或执行证据，应保留“无法确认”。进一步判断文件是否真的读成功，还要看返回内容。可对照[现有路径推演测试](../tests/source.test.mjs#L89-L95)，该测试只验证教学界面的分支选择。

### T3、T4、T6 · 日志里有原文，下一次请求还带着它吗？

以一份写着“深圳，3–5 年，仅限校招”的岗位说明为例。假设摘要保留了城市和年限，漏掉了“仅限校招”。学员要判断下一次请求还能否用这条来源排除校招岗位。

| 对照 | 如何处理工具结果 | 为什么值得比较 |
|---|---|---|
| Learn Claude Code | [第一课](https://learn.shareai.run/zh/s01/)把结果追加到消息列表。[第八课](https://learn.shareai.run/zh/s08/)引入压缩，一种练习用占位文本替换旧工具结果。 | 先让学员看到消息越来越长，再让他判断删减信息的代价。练习里的保留条数只适用于教学代码。 |
| Claude Code | [官方说明](https://code.claude.com/docs/en/how-claude-code-works)描述了会话在本地留档，以及上下文接近上限时对话会被摘要，早期细节可能丢失。 | 能恢复会话与本次推理保留全部细节是两个问题。文档没有证明本例中的限定词一定会丢失。 |
| DSH | [可见范围替换](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/surface.ts#L246-L261)改变要取出的事件编号，并更新内容版本。[deriveMessages](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L598)据此重新整理消息，再交给 [buildRequest](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L725)。 | 保留原始记录便于追溯，调整可见内容能节约上下文。代价是要维护哪些事件仍然可见，并在替换后更新缓存。此处展示可用机制，未推断自动压缩何时触发。 |

**已有例子**　[Session 测试](../tests/source.test.mjs#L109)中，5 条事件生成 3 条消息。用摘要替换工具结果后，事件增至 6 条，消息仍有 3 条。旧数组保留“返回 3 条岗位”，新数组最后一条变成“改成简短摘要”。拿两份数组只比长度会漏掉什么？

**迁移到实战**　沿[岗位案例](job-research-agent.md#mechanism)从第 3 步结果追到第 4 步请求。检查限定词最早在哪一处消失。若工具原文已有、摘要缺失，优先检查摘要策略。若出站请求仍带着限定词，再检查筛选逻辑。缺少请求记录时，只能确认会话层的变化。这个限定词实验属于新增设计，现有岗位回放不能代替它。

**扩展阅读**　[LangChain 的 ToolMessage](https://docs.langchain.com/oss/python/langchain/messages#tool-message) 允许程序把补充数据放进 `artifact`，该字段不会发给模型。它解决的是工具返回时哪些数据要交给模型，与后续压缩处在不同阶段。做排查时先看信息第一次有没有进入模型消息，再查后来是否被替换。

### 后续比较如何验收

每一题记录任务、输入、版本、工具权限和可见证据。能控制条件时一次只改一项，跨产品无法对齐的条件要标出。把“文档描述、源码分支、运行观测、设计推断”分别标明。对比页默认展示一个问题和两份证据，选择后再展开源码与解释。学员能在新例子里定位第一处差异，或指出需要补哪条记录，才算通过。

| 待研究专题 | 固定条件与变化 | 需要解释的取舍 |
|---|---|---|
| T4 循环 | 保持回复文字一致，比较有无结构化工具指令的路径 | 如何区分口头承诺、调度和实际执行？ |
| T5、T7 工具扩展 | 同一个只读工具，对照通过 MCP 暴露与宿主内注册的路径，分别说明两端支持范围 | 接入成本、权限控制、故障隔离分别落在哪一层？ |
| T8 子任务 | 给子任务一份含唯一标记的材料，对照只返回结论与附带证据的情况 | 如何减少主会话占用，同时让主任务核实结论？ |

## 学完一次，应该能解释什么？

两次运行都显示正常结束，都向模型发了两次请求，也都成功调用了一次读取工具。为什么只有其中一次有依据断言“无水印 PDF 不能免费导出”？

第一次使用时，让学员在看到答案之前找到决定性的那一行，追到对应的工具调用，再查这行文字是否真的进入下一次请求。最后换一个条件，请他预测差异会先出现在工具结果、请求内容，还是最终回答中。**能指出第一处差异、解释相关源码、说清证据的限度，才算学会这一个问题。**

面向三种使用方式。初学者可在没有账号和密钥时阅读源码、操作推演或查看已审核回放。开发者可以找到真实 Python 入口，在本地修改允许的条件并复现。研究者可以按版本检查失败样本、补充观测，保留与预测相反的结果。

本工程可以离线独立使用。理论文章和研究结论由知识库维护。本仓库负责实验代码、可独立阅读的问题说明、观测、对照和回放。AI Agent Builder 后续按专题接入成熟成果。当前范围不包括云端账户、通用聊天、任意脚本托管和业务系统接入。

<a id="workbench"></a>

## 工作台怎样帮助学员理解源码

**仅查看合成示例。** 打开[交互原型目录](../frontend/examples/)，把同目录的文件放在一起，用浏览器打开 [index.html](../frontend/examples/index.html)。已克隆本仓库的 macOS 用户可以在根目录执行 `open frontend/examples/index.html`。GitHub 文件页只显示源码。原型无需服务器或密钥，除主动点击官方链接外不发出请求。

![交互原型的架构画布，重试回到同一步，工具结果回到下一步，文本分支进入结束检查。](compare-workbench.svg)

图中是交互界面的左侧画布。橙色标记当前节点，绿色表示当前样例已走过的路径，灰色虚线表示没有走过的分支。节点是相关方法的分组，箭头表达简化的控制流和数据流，不能视作逐行调用栈。当前仅展示普通输入、单轮、单工具、无排队消息的几种路径。

### 在同一张图上完成三种调查

| 从哪里开始 | 自己操作 | 核对什么 |
|---|---|---|
| 第一处差异 | 保持 B 与 W，点「定位首个差异」，再点「只看差异」 | R1 的回复里 `limit` 首次不同。此时文件还没被读取。选择 read 后再看 `totalLines` 相同但 `lines[1]` 只出现在 B |
| 结果的去向 | 从检查器的 C1 访问记录选择 `tool/result`，再选 R2 的 `tool_result`。也可直接点底部 R2 | 对照 [batch.ts](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/tools/src/batch.ts#L247-L261) 和 [serialize.ts](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/llm/llm-deepseek/src/serialize.ts#L118-L146)，查 C1 如何把调用、结果和下一次输入关联起来 |
| 控制流为什么改变 | 把当前路径换成 R，再换成 D。在「全图」和「本次路径」之间切换 | R 多了一次网络尝试，仍然只有两步。D 直接给文本，绕过整条工具路径。选择 G 时，R2 收件未知，不能把缺测解释成工具没有返回第二行 |

**三个区域共享一个选择。** 架构画布允许平移、缩放和单独展开。重复访问的节点标注次数，可再次点击或用检查器下拉框定位。中间保留固定版本的官方源码、所在行、分支条件及上游链接。右侧按照节点、步骤和尝试对齐两组样例，列出输入、返回和差异，也可以展开示例 JSON。对照中不存在的访问单独提示，不强行找另一行替代。

**底部只负责定位。** 控制流、请求与响应、工具调用分别占一条轨道。可直接跳到任一事件，播放、暂停、拖动或变速。横轴是样例中的事件顺序，不能按条块长度计算耗时。正式接入数据后，只有同一时钟的成对测点才显示耗时。读者无需答题或依次翻页。

**验证范围。** B、W、R、D、G 均是浏览器中生成的独立示例，字段为教学投影。R 模拟一次 503 后重试，G 模拟丢失收件记录。源码引用用于核对条件，未实测具体方法。真实运行、真实记录导入、实时监测与下文的队列练习仍待实施。

### 另一个例子 · 没有运行记录，也能练习读源码

T4 的问题 4.1 可以先做一个只读源码的分支练习。给定第 1 轮第 1 步已经产生普通文本，没有取消，第一次检查时两个队列都为空。停在 `agent/turn-stopping` 钩子返回前。让学员选择如何投递同一句更正，再预测下一步。全程标为“推演”，不产生实际调用记录。

```mermaid
flowchart TD
    A["钩子中如何处理更正？"] -->|steer| B["本轮有待处理消息"]
    A -->|followup| C["下一轮有待处理消息"]
    A -->|不追加| D["两个队列都为空"]
    B --> E["准备本轮第 2 步"]
    C --> F["结束本轮"]
    D --> F
    F --> G{"收件箱仍有消息？"}
    G -->|有| H["进入下一轮"]
    G -->|无| I["驱动回到空闲"]
    classDef warm fill:#FFE5B5,stroke:#A65B13,color:#392700
    class A,G warm
```

选 `followup` 时，只揭开[投递目标](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L168-L187)与[第 382 行](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L378-L383)。先问“还有一条消息，为什么会退出本轮？”再揭开[第 415 行](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L407-L421)。前者只查本轮队列，后者检查整个收件箱。换成 `steer` 后请学员指出第一次不同的判断。若将来拿到钩子观测记录，再把实测路径并排放在推演旁。

### 完整工作台规划 · 三个入口共用一套记录

| 入口 | 默认内容 | 关键操作 |
|---|---|---|
| 专题学习 | 先显示研究问题、前置知识、现有材料和可用学习方式 | 从整体路径展开到方法、参数与返回条件。没有数据时读源码或做推演 |
| 对比回放 | 显示两次运行的共同条件、不同条件和首个有依据的差异 | 按相同动作对齐、逐步揭晓、跳回首次差异。可切换到单次回放 |
| 运行记录 | 按问题、材料、版本、模式、日期与状态检索，保留失败记录 | 查看证据、复制条件重跑、离线复判、删除本地记录或导出脱敏样本 |

「新建运行」从具体问题进入，展示本次可改的条件、是否联网、请求上限和停止条件。支持直接复制当前已有命令。计划中的实验不提供虚构的启动命令。学员可以在自己的编辑器里修改 Python，变更后的记录带实验版本标识。浏览器不直接执行输入的代码。

### 交互规则

- **联动。** 选中节点时，左侧展示上下游，中间展示该版本源码与条件，右侧展示实际值、来源、缺口。底部按事件或步骤移动，同一轮的重试可以展开。回退只移动阅读位置，不撤销工具动作。
- **控制。** 「暂停回放」只暂停显示。实时观察时显示“后台仍在运行”和新增记录数，可跳回最新位置。「取消运行」单独操作。已经发出的动作需查外部回执。
- **证据。** 实线和文字“已观察”表示有匹配的记录。虚线和“源码推演”表示预计路径。缺口显示“未采集”，也允许显示“已确认未发生”。颜色只作辅助。源码映射无法确认时仍能读版本说明。
- **可用性。** 窄屏切换「路径 / 源码 / 证据」，保持同一选中项。拖动均提供键盘按钮，支持前后一步、跳到差异、关闭动画和表格视图。载入失败时保留已加载记录。
- **失败也可学习。** 无 SDK 时仍可读图和离线回放。无已审核样本时给出推演。接收中断时显示最后保存的位置。无密钥时关闭官方模型入口，保留本地受控实验。

<a id="topics"></a>

## 九个专题，逐题决定是否动手

**选择标准。** 能改变一个条件、独立观察结果且有办法验证判断，就设计实验。依赖内部时机、额外运行环境或外部成本时，先安排推演或有来源的回放。涉及方案选型和业务判断时，优先做材料判读。没有观测依据时可以保留为阅读题。

下表沿用课程的 25 个问题。**已有**指仓库中存在可复用的局部代码。**计划**指建议新增的实践。**条件**项只有满足表中依赖后才开放。**判读**和**推演**可作为完整的学习方式。它们都不要求为每题新建脚本。

| 专题与问题 | 学习方式和操作 | 判断依据或实践边界 |
|---|---|---|
| T1 任务选择 · 1.1 材料齐全还要查吗 | 判读。拿走两页说明中的一页 | 区分仍可确认的结论与缺失依据。无需启动 SDK |
| 1.2 固定规则需要 Agent 吗 | 判读。对照固定地址、固定规则与需另查公告的任务 | 说明哪一步需要临时决策，允许选择普通程序 |
| 1.3 自主找资料有收益吗 | 条件。固定同一批文案和验收答案，比较人工备料、固定取材和模型自主查找 | 计漏改、误改、人工时间、请求和费用。没有共同标准或预算时只判读 |
| T2 启动 · 2.1 谁启动谁 | 已有入口，计划增加启动观察。对照工作目录、运行目录和实际 dsh | 追 Python 初始化与首份请求。没有进程证据时只画源码路径 |
| 2.2 配置写了就生效吗 | 已有 [profiles](../review/__main__.py) 可比较两种 Profile。计划再只改读取能力开关 | 比启动条件、工具清单与收件定义。切换整个 Profile 不能把差异归因于某个开关 |
| T3 会话 · 3.1 选角色选中了什么 | 条件。先读角色定义，能取得有效配置后再对照两种预设 | 查模型、指令与工具范围。角色名无法证明恢复了历史 |
| 3.2 是否真的接回旧会话 | 已有 [sessions](../review/__main__.py)。取走旧文件，对照原会话、新会话和重启恢复 | 会话编号、首次请求的旧标记与重新读取记录一起判断 |
| T4 循环 · 4.1 已经回答为何继续 | 推演。把更正消息放进本轮下一步、下一轮或不追加 | 在[停止前](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L373-L384)和[轮末](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L407-L421)各预测一次。能控制钩子时再实测，普通输入不冒充内部投递 |
| 4.2 工具结果去了哪里 | 已有 [01A](../agent_loop.py) 和 [01B](../real_loop.py) 提供局部依据。基础对照 B/W 改变读取行数，综合对照改变[岗位招聘类型](job-research-agent.md#trace) | 基础题查 C1 与 R2。综合题查 C2 与 R3，再看是否补搜 |
| 4.3 重试和改参如何区分 | 已有 01A 的错误与改参。计划让受控端首次返回 503 | 同一步的新请求与下一步的新工具编号分开，不能只数 POST |
| T5 工具 · 5.1 谁决定清单 | 已有 Profile 对照。计划固定角色改变可见工具 | 查候选、本步声明与实际调用。未观测对象身份时不判断同名替换 |
| 5.2 提问是否改变工具定义 | 计划。固定会话初态与配置，分别问候和查文件 | 对照首次请求中消息、工具名和参数定义。结论限定本配置 |
| 5.3 为什么没有读到正文 | 已有错误示例。计划逐一设置未列出、未选择、拒绝、文件缺失和读取不全 | 区分清单、模型回复、尝试、结果和正文。不以一次调用推断工具体已执行 |
| T6 上下文 · 6.1 历史在就一定发出吗 | 复用 T3 与 T4 的记录，沿同一标记查结果、可见区间、出站块 | 能追到哪层就报告哪层，缺可见区间时只核两端 |
| 6.2 单次结果过长还是历史过长 | 条件。分别增大一份结果和累计轮数 | 必须能确认转存、裁剪或摘要确实触发。读一行实验不能证明压缩 |
| 6.3 恢复了为什么仍答错 | 判读。对照旧条款、新条款与生效日期 | 分开判断“旧信息带回来了”和“适用于今天”。可复用历史样本 |
| T7 插件与 MCP · 7.1 插件等于工具吗 | 条件。准备只监听事件和注册两个工具的原生插件 | 观察插件启动和工具登记。无原生宿主实验条件时走读注册路径 |
| 7.2 谁负责清理 | 源码推演。沿依赖、Fiber 和 Effect 标注释放顺序 | 仅在生命周期测点可用时回放。不能由下一次工具消失推断资源已释放 |
| 7.3 该补指引还是能力 | 判读。分别处理步骤遗漏、缺查询、跨宿主使用和生命周期监听 | 给出选择指引、工具、MCP 或原生插件的依据。无需调用模型 |
| 7.4 卸载与断开为何不同 | 条件。受控本地 MCP 服务与宿主就绪后，分别撤销注册和断开服务 | 比较下一次请求、调用和服务端收件。在途调用单列 |
| T8 协作 · 8.1 子任务交回给谁 | 条件。具备父子通知与委派入口时，分别追踪父子会话 | 检查任务归属、父级领取与后续请求。缺父子关联时只推演 |
| 8.2 第二个助手独立吗 | 先判读继承范围。有独立材料、正确答案及预算后再比较自查与复核 | 排除任务文本泄露，核对独立读取、纠错、新增错误和费用 |
| T9 执行治理 · 9.1 能查就能发布吗 | 计划。限定本地模拟收件箱，让查询允许、提交拒绝 | 分开看工具权限、审批、执行守卫与收件端结果。不能外推到生产权限 |
| 9.2 取消时对方收到没有 | 条件。用模拟端点控制发送前、收件后回执前和完成后的时点 | 分开核对取消请求、最终状态和外部收件。无受控时点就做回放题 |
| 9.3 回执丢了能重发吗 | 计划。复用同一收件箱，按业务编号查是否已接收 | 区分已收到、确认未收和未知。保持合成数据，避免真实重复操作 |

<a id="delivery"></a>

## 交付顺序与验收

课程按问题难度学习，工程按证据能否复用安排。学员第一次接触 T4 时可以先操作队列推演；工程第一步选择 4.2，因为现有代码已经能从两个位置检查工具结果。

| 阶段 | 交付范围 | 何时算完成 |
|---|---|---|
| 本次设计 | 产品、技术、界面示意与 Python 接入方案 | 九个专题能查到学习方式、边界与判断依据。现有、计划、示意清楚分开 |
| P2.4 部分验证 | [岗位研究 Agent](job-research-agent.md#verify) 用内置网页工具完成离线对照，官方联网与构建映射待验证。需要排查基本读写时复用[文件对照](runtime-integration.md#first-pair) | 在可追溯环境中取得成对记录，能离线重判，缺收件与串会话不能误判通过。缺构建映射时不能标成同版本验证 |
| 工作台首版 | 一个专题、一个问题。实现导入回放、三栏联动、逐步揭晓、对比和证据判断 | 无密钥启动后能从文件答案回到一条具体收件记录；断开网络仍能重看。去掉收件记录，页面应明确提醒证据不足 |
| 本地运行与专题扩展 | 接入受控运行，再复用 Profile、会话和改参实验。官方模型另设显式入口 | 同一条件下命令行和页面得到一致判定，运行异常能恢复已保存的记录。新增题能说明它多验证了什么 |
| 按专题移交 | 先交付离线阅读与脱敏样本，再评估服务端执行 | 在目标端可复现选中节点、关键差异与判断依据。执行服务单独验收，见[迁移方案](technical-design.md#transfer) |

**用三道题验收学习效果。** 首次使用者能否区分“一次输入”和“两次请求”？能否指出第二行第一次缺失的位置？换成工具成功但收件记录缺失的样本，能否主动选择“证据不足”？评审时记录答案及引用的证据。只完成播放或口头作答而未指出依据，保留为待复核。

本地首版不做多用户托管、在线任意编辑执行、全量源码镜像或九套独立工作台。某个专题没有必要的实验条件时，仍可独立完成它的阅读和判断任务。
