# DeepSeek Harness 机制课

每课从一个具体问题开始。先判断最简单的做法能不能满足要求，再比较框架的处理和代价。点进目录可以直接读讲义，交互图在[阅读站](../README.md#打开学习路径)。

| 专题 | 先想一想 |
|---|---|
| [s01 Agent Loop · 智能体循环](s01/README.md) | 模型一定要用 Agent Loop 吗？ |
| [s02 Tool Use · 工具调用](s02/README.md) | 看到了工具调用，为什么工具可能一次也没运行？ |
| [s03 Permission · 拒绝与错误](s03/README.md) | 没有执行工具，模型怎么知道哪里出了错？ |
| [s04 Tool Results · 结果回写](s04/README.md) | 同一个工具调用两次，后发先回怎么办？ |
| [s05 Todo List · 待办清单](s05/README.md) | 最后一项填错了，前两项要不要先保存？ |
| [s06 Plan Mode · 计划模式](s06/README.md) | 切换模式后，这一步就应该生效吗？ |
| [s07 Skills · 技能加载](s07/README.md) | 目录里明明有这项技能，为什么还要再查？ |
| [s08 Subagent · 子智能体](s08/README.md) | 子任务已启动，父任务能把它当成答案吗？ |
| [s09 Session · 会话事件](s09/README.md) | 先告诉别人来了新消息，再写入会怎样？ |
| [s10 Message History · 消息派生](s10/README.md) | 读过三条记录，为什么只给模型两条消息？ |
| [s11 System Prompt · 系统提示](s11/README.md) | 多个插件都能写提示，谁来决定模型先读哪段？ |
| [s12 Compaction · 上下文压缩](s12/README.md) | 已经收到半段摘要，能用它接替原文吗？ |
| [s13 Tool Scheduling · 并发调度](s13/README.md) | 两个读取之间夹了一次写入，后一个能先跑吗？ |
| [s14 Model Retry · 请求重试](s14/README.md) | 对方说等十秒，本地最多等三秒，应该等多久？ |
| [s15 Timeout · 超时与取消](s15/README.md) | 时间已经到了，为什么还要等工具返回？ |
| [s16 Schedules · 定时任务](s16/README.md) | 同一句定时指令，明天应该在哪段对话中执行？ |
| [s17 Plugin Manager · 插件管理](s17/README.md) | 包已经安装了，为什么扩展列表里没有它？ |
| [s18 MCP Tools · 外部工具](s18/README.md) | 两台服务都有同名工具，模型怎么选对一个？ |
| [s19 Agent Teams · 团队协作](s19/README.md) | 已有人认领，为什么还不能开始？ |
| [s20 SDK Entry · SDK 入口](s20/README.md) | 一行以斜杠开头的文字，应该执行还是交给模型？ |

## 怎样维护一课

1. 在本课的 README.md 中，前五个二级标题依次写引子、设计取舍、深入探索、换个条件和自测。引子用一段提出问题。设计取舍与换个条件各用两段，分别写朴素方案和改进、问题和推导。自测用题干、勾选列表和解释三段。段落之间空行。末尾保留指向固定版本的原文链接。
2. 在 source.json 中按文件和行区间保留原文。关键语句配上中文读法，说明数据或判断如何变化。源码依据见 [DeepSeek Harness 694d7922](https://github.com/deepseek-ai/deepseek-harness/tree/694d792285df923a7c11ae86cd107c66d8e082e8) 和 [MIT 许可](LICENSE-DeepSeek.txt)。
3. 在 simulation.json 中定义参与者、操作和各分支的动作顺序。同一操作只写一次，文件和行号必须落在本课选段内。路径是手工整理的教学推演，不代表真实执行记录。
4. [第一课](s01/loop.js)另有可执行的策略对照。浏览器与 Node 运行同一个程序。模型选择由规则模拟，只读取内存中的示例。运行 `node course/s01/loop.js` 可查看默认结果，网页还可调整读取上限、补充固定规则。

## 怎样核对

在仓库根目录执行 `node --test tests/navigation.test.mjs`。准备好上述固定版本的上游源码目录后，可以执行 `node course/verify.mjs /path/to/deepseek-harness`，对照本地文件的实际内容、注解位置和讲义链接。脚本仅读取本地文件，版本由调用方选定。它无法自动判断教学解释是否恰当。

站点按课读取这些文件。[离线导出器](../frontend/learn/export.mjs)把同一批文件打包成独立 HTML。请在课程目录修改内容，导出物可重复生成。
