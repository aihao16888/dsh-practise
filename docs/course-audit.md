# Learn DeepSeek Harness · 20 章内容审计

> 历史基线。以下结论保留第 6 版的审阅现场。请对照[课程结构、禁止项和本轮完成范围](product-design.md#全站框架)查看已修复项与后续缺口。

2026-12-24　｜　审阅对象为 [test · acb6de5](https://github.com/aihao16888/learn-deepseek-harness/tree/acb6de5adf3334f185617f4f63551f535b5ef2ea/course) 与第 6 版离线阅读页

**结论**　这套材料适合已经知道机制的人查找局部实现。作为新手课程，它缺少一条可以从头追到尾的执行过程。读到最后，读者可能知道工具名和调用编号的区别，却说不出第二次模型请求里为什么多了一个工具结果。另有三处情境与源码路径冲突、一处源码行定位偏移，应先纠正。

## 一、对标时应该学什么

[Learn Claude Code 网站](https://learn.shareai.run/zh/s01/)展示 20 个专题。[教学仓库](https://github.com/shareAI-lab/learn-claude-code/tree/448c75bb596917ad196cc1fb7558f459c5c50fdd)当前主线是 17 章。以下按机制对照。它的教学代码只用于研究讲法，DeepSeek 的实现结论以[上游固定版本](https://github.com/deepseek-ai/deepseek-harness/tree/694d792285df923a7c11ae86cd107c66d8e082e8)为准。

| 参考材料做到了什么 | 我们当前的断点 | 应当如何验证 |
|---|---|---|
| [循环](https://learn.shareai.run/zh/s01/)从人手动执行、粘回结果开始，逐步把这件事交给程序 | s01 比较策略后，换成一套无关的框架分支 | 同一个问题能从输入追到第二次请求，明确是谁添加了哪条信息 |
| [工具](https://learn.shareai.run/zh/s02/)沿用上一课的循环，只换工具分发方式。[权限](https://learn.shareai.run/zh/s03/)再问能力扩张后的限制 | s02 和 s03 都在解释提前返回，读者学不到工具如何被发现、谁作出权限判断 | 添加一个工具后，读者能指出哪一处变了、哪一处保持不变 |
| [清单](https://learn.shareai.run/zh/s05/)先让人看到长任务如何丢失目标，再给它可检查的状态 | s05 花主要篇幅讲标题去重 | 删除清单后，指出哪个阶段看不到进度，清单能持续多久 |
| [上下文压缩](https://learn.shareai.run/zh/s08/)先展示消息不断增长的后果，再讨论处理顺序 | s12 从摘要已生成一半讲起 | 读者能画出处理前后，分清旧记录、当前可见内容和下次请求 |
| [网站收束课](https://learn.shareai.run/zh/s20/)把独立机制放回同一轮执行 | s20 停在斜杠指令识别 | 用普通输入追踪一个完整回合，说明哪些机制本次没有参加以及原因 |

参考仓库的 [s02 模拟数据](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/data/scenarios/s02.json)也预先编排了步骤。它具体给出文件内容、拟做的修改、工具调用和返回。预设推演本身可用。优先补齐数据如何变化，以及它为何改变下一步。没有必要先为每一章各做一个独立程序。

## 二、四个需要先纠正的具体问题

| 课程现象 | 核对结果 | 最小回归检查 |
|---|---|---|
| [s06「状态相同」](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s06/simulation.json#L121-L132) 把再次选择已开启状态画成清除等待中的选择 | [设置入口](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L480-L517)在没有相反待处理意图、目标已经一致时直接返回 noop。没有进行中的轮次且目标改变时可立即写入。第 509–511 行清理的是已经存在的待处理意图 | 区分空闲时切换、轮内切换、重复选择和撤销待处理切换。不要用相同的零条新增事件证明相同的执行过程 |
| [s13「未声明安全性」](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s13/simulation.json#L146-L159) 在判断方法缺失时先经过第 174 行，再走第 173 行 | [执行模式](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L170-L179)在第 173 行已按独占返回，无从执行第 174 行 | 分别测试方法缺失、方法返回 false、方法抛错。结果都可为独占，经过的代码不同 |
| [s16「选择交付目标」](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s16/simulation.json#L26-L38)把 targetFor 定位到第 391 行 | [创建参数](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/schedule/tool-schedule/src/index.ts#L388-L392)在第 390 行求值，391 行是后续参数及结果变换 | 点击目标动作必须定位到包含 targetFor 的行。展示求值顺序和行号顺序的区别 |
| [s20「普通输入」](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s20/simulation.json#L151-L161) 经过查询命令清单和命令解析器 | [服务端入口](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/server.ts#L397-L437)在第 398 行先检查斜杠。普通文本跳过此命令分支，直接进入第 432 行的 prompt。解析函数自身有防御检查，不能推断外层一定调用它 | 普通文本不得走这个分支的 401、404 行。另测 /compact、/compact 附加文本、未知命令和已匹配命令执行失败 |

## 三、为什么加了四个入口仍然显得单薄

- [解析器](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/frontend/learn/course.js#L11-L24)按章节顺序和段落下标取内容。[学习页](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/frontend/learn/chapters.js#L22-L30)对 s02 至 s20 只显示一段引子与两段设计说明。统计这三段正文为 142–184 个汉字，未计标题、图文、其他标签页或代码。用内存副本给 s02 设计说明增加第三段后，学习视图 HTML 完全相同。先允许正文按需组织，否则补写内容可能不可见。
- [首图](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/frontend/learn/diagrams.js#L161-L176)对后 19 课复用同一分叉。判断适合分叉，配对应画交叉连线，并发应画时间轴，缓存应画两次快照。已有部分专题在深入探索中使用了专门图，宜把解释主问题的图移到最前。
- s02 到 s20 的讲义正文没有指向其他课的相对链接。页面有上一篇和下一篇，但读者不知道下一课要解决当前机制留下的什么问题。参考仓库前 16 章均有尝试和过渡段落。
- 20 章各只有一道二选一。s02 考 267 和 394 两个行号，s13 开头问执行顺序，末尾考并行上限。要求读者预测一个没见过的变化，才能知道他是否懂了。本轮没有做真人学习测试。
- 现有[机制对照](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/frontend/learn/site.js#L24-L38)比较了四组 DSH 内部接口。若要做跨框架比较，应明确写出教学模型的简化、DSH 多出的条件，以及这会怎样改变同一输入的结果。不能把教学仓库当作商业产品的内部实现。

## 四、逐章审阅

每章列出当前最影响理解的问题、建议的核心画面和一道能验收理解的问题。编号沿用当前课程。以下建议均为理论教学。

### s01　智能体循环　｜　同一个问题为什么会发出第二次请求？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s01/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s01/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s01/source.json)

比较固定规则和循环是好的开头。但[演示程序](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s01/loop.js#L11-L43)只检查关键词，每次用最新文本覆盖 context，无法展示历史如何保留。上方三种策略和下方六个源码分支独立选择。

**建议画面**　并排画第一次与第二次请求。依次加入助手的读取指令、带编号的工具结果，标明谁更新了会话，下一步从哪里取。再分出直接取值和继续解释两条路。

**验收问题**　程序读到数字就返回，哪一次模型请求消失？若不写回结果，下一次请求少了什么？


### s02　工具调用　｜　模型说要读文件，哪一步真的读了？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s02/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s02/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s02/source.json)

开头给了同批两项，演示把两项拆成互斥路径。读者看到批量入口与单个实现，却看不到同一批中两项如何分别产生结果。

**建议画面**　画一批两个调用，各带名称、编号和参数。沿定义查找、准备、分发到[批次槽位](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L154-L183)。让一项获准，一项在准备时结束。

**验收问题**　这批有几个调用请求、几次工具函数执行、几个结果？增加一个工具时循环为何可以不变？


### s03　拒绝与错误　｜　工具没运行，是权限拒绝还是根本没找到？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s03/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s03/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s03/source.json)

英文标题 Permission 覆盖过大。[准备阶段](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L191-L205)可能捕获查找或拒绝检查的异常。图上“查找异常”的输入却写检查抛错。第 267 行只能证明这条提前返回路径，不能单独证明权限拒绝。

**建议画面**　画出查找抛错、明确返回拒绝原因、具体工具执行失败三个来源。若保留权限标题，还应补决策规则来自哪里、何时询问和放行的源码证据。

**验收问题**　只给 isError 和第 267 行，能否下结论说用户没有权限？还要看什么？


### s04　结果回写　｜　乙先完成，为什么甲仍先写入？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s04/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s04/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s04/source.json)

引子有甲乙两次读取，模拟只剩甲和日志开关。文章讨论编号配对，漏掉[按原序提交](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L138-L149)。完成时间、提交顺序、请求身份是三件事。

**建议画面**　让乙先填第二格，第一格仍空，所以暂不提交。等甲填第一格后按甲乙顺序提交，再对照 callId 和来源事件位置。

**验收问题**　乙已完成、甲还没回来时，哪一格有值，已有几条结果通过这批的有序提交？


### s05　待办清单　｜　为什么任务做了一半，清单不能一直保留？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s05/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s05/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s05/source.json)

主要讲标题去重和进行中数量，缺少清单如何帮智能体记住进度。遗漏了[清单状态的生命周期](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L155-L171)。

**建议画面**　画当前清单在首次写入、整份覆盖、轮次结束、下一轮开始时的快照。把重复标题放到写入失败的旁支。

**验收问题**　轮次结束与下一轮开始之后，可见清单有什么区别？当前清单清空等于删除历史事件吗？


### s06　计划模式　｜　点下计划模式，当前请求会立刻改变吗？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s06/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s06/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s06/source.json)

见第二节。还应解释[计划指导与执行限制](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L1-L19)的区别。读者可能误以为模式开关直接封锁工具。

**建议画面**　画空闲与轮内两条时间线。区分用户选择、待处理意图、写入会话、步骤使用指导四个时刻。

**验收问题**　相同点击发生在空闲和轮内，产生的事件为何不同？仅凭开启计划模式能否证明写操作被禁？


### s07　技能加载　｜　模型怎样从知道有一项技能，走到读到它的正文？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s07/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s07/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s07/source.json)

从技能被移除这个例外开讲，正常情况下索引、正文、执行能力的差异还没建立。

**建议画面**　让三个技能只露出名称和摘要，选中一个再展开其正文。对照[摘要和详情的两次检查](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/skill/tool-skill/src/index.ts#L174-L194)，中间删掉该技能再看结果。

**验收问题**　拿到正文能证明里面描述的操作已执行吗？为何只查一次目录不够？


### s08　子智能体　｜　如果把长调查交给另一个智能体，父级最终看见什么？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s08/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s08/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s08/source.json)

开头问结果交付，中间转向提供方更换。当前[选段](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L333-L358)能证明指定父级与得到启动名称，没有追到成果如何送达。

**建议画面**　画父子两条消息线，分别标出委派内容、启动回执、最终成果。对交付部分另补接收端证据，不能按参考项目推断 DSH 只回传摘要。

**验收问题**　关闭结果交付后，启动仍可成功。父级能否继续依赖子任务的结论？


### s09　会话事件　｜　谁先知道一条工具结果已经产生？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s09/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s09/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s09/source.json)

回调顺序讲得清楚，但读者不清楚事件、可见消息、持久化各做什么，下一课重新起头。

**建议画面**　沿前面的读取结果画出校验、收集监听者、写内存、追加数据、通知。让数据追加失败，保留已经发生的动作，再接 s10。

**验收问题**　[内存已写但通知未发](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L481-L498)时，可以确认什么？哪些事实仍需持久化证据？


### s10　消息派生　｜　读取了三个位置，为何只得到两条消息？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s10/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s10/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s10/source.json)

这一课的数量差值得保留。但开头把位置、发送进度混在一起，例子单列工具结果却没交代对应调用，容易被误认成完整合法的请求。

**建议画面**　标明局部切片，补上前文的调用关系。画[可见位置、缓存、读取进度](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L594)，分别演示追加一条和原地替换一条。

**验收问题**　长度同为三，为什么一组可以复用，另一组必须重建？派生完就等于已把请求发出了吗？


### s11　系统提示　｜　两段提示同序，模型到底收到哪段文字？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s11/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s11/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s11/source.json)

模拟描述“允许替换”“保留原文”，没有给出一份能手算的实际输入和最终字符串。排序可能被理解成冲突裁决。

**建议画面**　给两段同序、名称不同、含同一变量的提示，一段关闭替换，逐步显示排序、展开、去空白与拼接。注明[完整提示覆盖的特例](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L807-L814)。

**验收问题**　交换注册顺序会不会改变普通同序段落的输出？出现互相矛盾的指令时，排序解决了什么？


### s12　上下文压缩　｜　压缩后，下一次请求到底少了什么？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s12/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s12/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s12/source.json)

[现有选段](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L140-L170)能证明生成检查和摘要包装，不能独自解释何时压缩、选择哪些消息、何时替代旧内容。

**建议画面**　同一会话画三幅快照，分别显示压缩前、候选摘要生成后、切换可见内容后。给最后一步补调用方证据，与 s10 的内容版本变化连接。

**验收问题**　摘要有文字但漏了单位，哪道检查能发现？拿到有效摘要是否已改变下次请求？


### s13　并发调度　｜　读取、改写、再读取，为什么后一次不能抢跑？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s13/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s13/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s13/source.json)

见第二节。自测只算上限，绕开了开头真正的顺序冲突。深入探索已有时间轴，适合前移。

**建议画面**　给出四项任务的开始、完成、提交三条时间线。前两项并行，第三项独占，第四项等待。对照[启动前复核](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L186-L217)和 s04。

**验收问题**　把并发上限从二改到十，哪两项仍不得重叠？若第二项先结束，它能先提交吗？


### s14　请求重试　｜　同样多发了一次模型请求，它是在重试还是推进任务？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s14/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s14/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s14/source.json)

介绍了退避计算，没讲清重试接在循环哪里。普通模式返回 next() 只是本层交还，无法断言整轮放弃。

**建议画面**　画两条对照路径，一条请求失败后在当前步重试，一条工具结果写回后进入新步。标出[策略筛选与次数预算](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/llm/llm-retry/src/index.ts#L210-L240)，用零抖动让读者手算。

**验收问题**　服务端建议十秒、本地上限三秒。能证明三秒后重试吗？能证明所有后续逻辑都不会重试吗？


### s15　超时与取消　｜　已经超时，为什么调用方还在等？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s15/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s15/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s15/source.json)

两秒通知、五秒返回的引子有解释力。欠缺上游主动取消与局部超时的对照，图只给了正常返回的两条路径及无期限分支。

**建议画面**　把已有时间轴前移。标出取消通知、下游返回、结果改写和[恢复原信号](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/guard/timeout-policy/src/index.ts#L57-L79)。下游抛错单列，避免误用正常返回路径。

**验收问题**　若下游抛错，哪些返回判断会跳过，哪一步仍执行？能否仅凭超时推断没有写入？


### s16　定时任务　｜　今天登记，明天谁让循环重新开始？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s16/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s16/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s16/source.json)

现在追到预约登记和列表查询，尚未覆盖到期触发。自测重复“能查到不等于执行过”。另有第二节的行号问题。

**建议画面**　分开画登记、到期、唤起会话、产生结果。前两种目的地各给一份实际字段示例。未核实的触发段需补证或收窄为“定时任务如何登记”。

**验收问题**　要证明昨晚的任务真正执行过，除预约定义外还要看到哪些记录？


### s17　插件管理　｜　包已经安装，为什么工具还没有出现？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s17/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s17/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s17/source.json)

讲义解释了[扩展清单保存](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L106-L127)。从读取配置到装载插件、注册服务与工具、最终被调用，仍然断开。

**建议画面**　追一项具体工具，例如 s05 的 todo_write。从依赖声明到插件 apply，再到注册与查找。标清安装时和运行时的界线。

**验收问题**　依赖存在、清单已保存、运行时能找到定义，分别能证明哪一步？当前缺哪一段来源？


### s18　外部工具　｜　两个服务都有同名工具，怎样保证发给正确连接？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s18/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s18/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s18/source.json)

命名问题具体，但用 T 代替工具，缺少本地参数、远端实际收到的内容与返回值。两列消歧图比通用分叉更有用。

**建议画面**　用甲乙同名 lookup，展示本地公开名、绑定连接、[发送原名与参数](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L224-L240)，再把返回接入 s04。

**验收问题**　两条远端日志都只有 lookup，怎样判断它来自哪次本地请求？只有前缀能否证明已执行？


### s19　团队协作　｜　有人负责、可以开工、更新成功，这三件事谁决定？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s19/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s19/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s19/source.json)

一个引子塞入依赖、归属和版本，模拟拆成三个独立操作，没让同一任务连续变化。[工具只提交预期版本](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/team/tool-agent-team/src/index.ts#L242-L255)。

**建议画面**　画甲完成前后乙的状态，加上两位成员同时读取第三版。区分服务返回的就绪值与列表过滤。要说明冲突处理需继续查服务实现。

**验收问题**　乙未出现在第一页，能直接认定没有负责人吗？只看到 expectedRevision 就能断定更新被拒吗？


### s20　SDK 入口　｜　从提交到拿到答复，中间发生了什么？

[讲义](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s20/README.md) · [模拟](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s20/simulation.json) · [源码选段](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s20/source.json)

见第二节。普通输入和命令识别适合作为入口知识。最后一课止于回执，没让读者把 20 章重新拼成一轮执行。

**建议画面**　把输入路由放在导论。用收束篇串起普通输入、步骤准入、请求、工具、写回、消息派生、退出。只在适当的分支挂接重试、权限、压缩与协作。

**验收问题**　拿到提交回执后，最早在哪个阶段才能指认模型答复？一次没有调用工具的请求会跳过哪些模块？

## 五、示范一节课如何讲透

### s04　先完成的结果，要不要先交给模型？

模型在同一次回复里提出两次读取。甲要读应用配置，乙要读网关说明。假设允许并发，甲耗时 800 毫秒，乙耗时 100 毫秒。两个工具都成功，且开启批次日志。以下时间只作推演。

**先猜一猜**　过了 100 毫秒，工具层已有一个结果。这时会话里已经追加了乙的结果吗？

| 时刻 | 甲的位置 | 乙的位置 | 批次下一项待提交 | 已按序提交的结果 |
|---|---|---|---|---|
| 发出两项 | 空 | 空 | 甲 | 无 |
| 乙先完成 | 空 | 网关说明 | 甲 | 无 |
| 甲也完成 | 应用配置 | 网关说明 | 甲 | 无，准备提交 |
| 处理第一项后 | 已处理 | 网关说明 | 乙 | 甲 |
| 处理第二项后 | 已处理 | 已处理 | 无 | 甲、乙 |

**看懂这张表，再读三个位置。**

1. [第 163–166 行](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L163-L166)用原来的位置保存结果。完成得快不会改变位置。
2. [第 138–149 行](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L138-L149)从下一个待提交的位置开始看。等的那一格为空，就先停下。乙可以先完成，提交时仍然等甲。代价是前面一项很慢，后面的结果即使准备好也会等待。
3. [第 252–265 行](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L252-L265)把原调用编号带进结果消息，另用事件位置回查对应的调用。前一个问题是“什么时候可以提交”，这一个问题是“提交的是谁的结果”。

**换个条件**　乙先完成后，甲始终没有返回。按这段正常提交逻辑，乙能否自己越过空位？如果收到取消，必须另看取消和清理分支，不能沿用“两项均成功”的假设。

**引向下一个问题**　两条结果都写入了会话，就一定已经出现在下一次请求里吗？继续读 [s09 会话事件](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s09/README.md) 和 [s10 消息派生](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/course/s10/README.md)。模型发出调用、工具完成、结果写入、消息被派生、请求送出分别有不同的证据。

## 六、改动顺序与检查方法

1. **先恢复可信度。** 改正第二节的三条路径和一处定位。给关键分支写“必须经过”和“绝不经过”的检查，连同前置条件一起核对。补充正文段落可见性的测试。
2. **再打通一条主线。** 从 s20 的普通输入开始，经过 s01、s02、s04、s09、s10 回到 s01。先让同一个例子工作，再将 s03 的拒绝、s13 的并发、s14 的重试接到准确位置。暂时不增加章节数量或岗位案例。
3. **其余章节按问题选择图。** 计划模式与清单看状态，重试与取消看时间，技能与系统提示看请求前后，团队协作看依赖。每篇交付前用一个没在原文中出现过的输入，检查读者能否预测变化并回到源码解释。
4. **最后做跨框架比较。** 例如参考教学循环在没有工具调用时直接收尾，DSH 的这条正常路径还要处理[停止通知及第二次检查](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L377-L383)。让两边同时收到一条新消息，比较各自示例覆盖的行为边界。

### 审计口径

- 核对 20 份讲义、20 份模拟数据、20 份源码选段和 s01 教学程序，与上述 test 提交的 61 个文件内容一致。从该版材料重新导出并与离线第 6 版逐字节比较一致。对标阅读网站相关专题并检查教学仓库 17 篇中文讲义的组织方式，未把网站与仓库目录按编号强行对齐。
- 在本地复跑 11 项测试并比对 19 个上游文件，68 段摘录与 89 处注解中的引用文本匹配。这只能验证片段和部分分支断言。[现有测试](https://github.com/aihao16888/learn-deepseek-harness/blob/acb6de5adf3334f185617f4f63551f535b5ef2ea/tests/navigation.test.mjs#L42-L75)检查 s20 走到提示且未执行命令，未禁止它走入命令解析过程。引用文本一致也不能证明模拟时每个动作都定位准确。
- 本次为讲义、页面生成逻辑和固定源码的静态审阅，辅以渲染和自动化测试。没有执行真实 SDK 对话，没有在生产环境测时，也未组织新手试读。对教学效果的判断是基于内容的评审，建议改动均未应用到仓库。

