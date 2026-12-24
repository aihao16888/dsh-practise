# DeepSeek Harness 机制课

目标是用 SDK 做出能查版本、有访问边界、答错时能识别的 Agent。打开学习路径，切换甲和乙，观察每加一项能力，读取次数和返回内容如何变化。

1. [循环](s01/README.md)让模型根据上一次结果继续判断。[工具](s02/README.md)接入真实数据来源。[权限](s03/README.md)限制能查哪些文档。接着在站内打开「执行钩子」，比较读取前拒绝和读取后拦截。最后用[结果回写](s04/README.md)配对每份文档和它的返回。
2. 从[会话](s09/README.md)区分事件与答复，从[消息](s10/README.md)确认模型收到什么，再回到[SDK](s20/README.md)决定是否向用户展示。用[可运行示例](../examples/version_agent.py)检查答错时能否拒绝交付。
3. 有了单次查询，再按需求接入外部工具、部门规则、协作和长任务。站内「下一篇」按能力递进，原编号用于检索。

下面按实际调用时间复盘。页面采用教学推演，Python 示例用本地脚本模拟模型，真实执行 SDK 和文件读取。

[应用提交](s20/README.md) → [首次模型请求](s01/README.md) → [工具分派](s02/README.md) → [原序提交](s04/README.md) → [会话追加](s09/README.md) → [整理可见消息](s10/README.md) → [再次请求与停止](s01/README.md) → [应用取回答复](s20/README.md)

第一次接触框架可先看图和两份请求。开发接入时，切换“读取被拒”，检查应用应该怎样报告结果。研究源码时，展开每步对应的 Python 或 TypeScript，寻找提前返回和调用条件。参考[课程要求](../docs/product-design.md#禁止项与验收)。

## 专题索引

每课从一个具体问题开始。先判断最简单的做法能不能满足要求，再比较框架的处理和代价。点进目录可以直接读讲义，交互图在[阅读站](../README.md#打开学习路径)。

| 专题 | 先想一想 |
|---|---|
| [s01 Agent Loop · 智能体循环](s01/README.md) | 查到“沿用主文档”，谁接着查？ |
| [s02 Tool Use · 工具调用](s02/README.md) | 模型说“查甲”，谁真的去读文档？ |
| [s03 Tool Refusal · 拒绝与错误](s03/README.md) | 能查甲，就能查乙吗？ |
| [s04 Tool Results · 结果回写](s04/README.md) | 乙先查完，为什么要等甲？ |
| [s05 Todo List · 待办清单](s05/README.md) | 只更新第二项，第一项怎么消失了？ |
| [s06 Plan Mode · 计划模式](s06/README.md) | 刚切到计划模式，为什么这一步还在执行？ |
| [s07 Skills · 技能加载](s07/README.md) | 只想改格式，模型要读完所有技能吗？ |
| [s08 Subagent · 子智能体](s08/README.md) | 子智能体已经启动，调查结果呢？ |
| [s09 Session · 会话事件](s09/README.md) | 页面刚收到通知，能读到新版本号吗？ |
| [s10 Message History · 消息派生](s10/README.md) | 三条会话记录，为什么只发给模型两条？ |
| [s11 System Prompt · 系统提示](s11/README.md) | 两段提示排在同一位，谁在前？ |
| [s12 Compaction · 上下文压缩](s12/README.md) | 摘要写到一半中断，旧对话还在吗？ |
| [s13 Tool Scheduling · 并发调度](s13/README.md) | 两次读取能一起跑吗？ |
| [s14 Model Retry · 请求重试](s14/README.md) | 最多等 3 秒，服务端却要求等 10 秒？ |
| [s15 Timeout · 超时与取消](s15/README.md) | 超时设了 2 秒，为什么等了 5 秒？ |
| [s16 Schedules · 定时任务](s16/README.md) | 明早继续，接着哪段对话？ |
| [s17 Plugin Manager · 插件管理](s17/README.md) | 插件装好了，为什么模型还找不到工具？ |
| [s18 MCP Tools · 外部工具](s18/README.md) | 两个系统都有 lookup，怎么调对一个？ |
| [s19 Agent Teams · 团队协作](s19/README.md) | 任务已经有人接了，为什么还不能开工？ |
| [s20 SDK Entry · SDK 入口](s20/README.md) | 调用一次 SDK，什么时候才算拿到答案？ |

## 怎样维护一课

1. README.md 开头为学习正文，先提出具体矛盾，再用 `<!-- graphic -->` 插入机制图。依次用 `<!-- explore -->`、`<!-- challenge -->`、`<!-- quiz -->`、`<!-- sources -->` 标出深入探索、迁移问题、自测和来源。标记单独成段。学习与探索可自由增加小节、段落、列表、行内代码和跨课链接。迁移题第一段为问题，后面是推导。自测写题干、勾选列表和解释。
2. 在 source.json 中按文件和行区间保留原文。关键语句配上中文读法，说明数据或判断如何变化。源码依据见 [DeepSeek Harness 694d7922](https://github.com/deepseek-ai/deepseek-harness/tree/694d792285df923a7c11ae86cd107c66d8e082e8) 和 [MIT 许可](LICENSE-DeepSeek.txt)。
3. 在 simulation.json 中定义参与者、操作和各分支的动作顺序。同一操作只写一次，文件和行号必须落在本课选段内。路径是手工整理的教学推演，不代表真实执行记录。
4. [第一课](s01/loop.js)另有可执行的策略对照。浏览器与 Node 运行同一个程序。模型选择由规则模拟，只读取内存中的示例。运行 `node course/s01/loop.js` 可查看默认结果，网页还可调整读取上限、补充固定规则。
5. 跨章案例维护在 [mainline](mainline/trace.js)。修改条件后检查每一步的发送方、接收方、请求数、读取数和可见消息。源码位置在 [extract.mjs](mainline/extract.mjs)，仅从固定版本运行 `node course/mainline/extract.mjs /path/to/deepseek-harness --generate` 生成选段。请勿手改生成物。

## 怎样核对

在仓库根目录执行 `node --test tests/navigation.test.mjs`。准备好上述固定版本的上游源码目录后，可以执行 `node course/verify.mjs /path/to/deepseek-harness`，对照本地文件的实际内容、注解位置和讲义链接。脚本仅读取本地文件，版本由调用方选定。它无法自动判断教学解释是否恰当。

站点按课读取这些文件。[离线导出器](../frontend/learn/export.mjs)把同一批文件打包成独立 HTML。请在课程目录修改内容，导出物可重复生成。
