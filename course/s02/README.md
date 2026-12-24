# s02 Tool Use · 工具调用

## 模型说“查甲”，谁真的去读文档？

上一章我们直接给了模型一条查询结果。现在拿掉这条预设记录。模型只给出工具名和文档编号，Harness 得找到一段能拿这个编号去查版本的程序。先沿甲这条线找出它，再看乙为什么停在半路。

<!-- graphic -->

## 是谁拿着账号去查？

假设企业给框架注册了一个只读工具 `published_version`。模型看到的是它能做什么、需要哪些参数。模型填入“甲”或“乙”，真正访问文档系统的是接入方写的工具函数。

这里故意让两份文档走同一个工具。只检查工具名，两条指令都会通过。应用还得根据当前用户的身份，逐份判断他能读什么。

## 从整批指令找到一次真正的读取

先找 `tools.execute`。复数的 `tools` 接收整批指令。框架查找定义，准备每一次调用。假设工具注册表已经收到应用提供的限制，乙在准备阶段就被拒绝，管线在第 267 行提前返回。

再找 `tool.execute`。单数的 `tool` 是选中的具体工具。只有甲走到第 394 行，调用企业提供的函数，读回第 3 版。

## 两条指令，一次读取，两项结果

甲的结果是“第 3 版”，乙的结果是“拒绝读取”。如果丢掉乙这一项，模型就不知道另一份文档究竟没查、还在查，还是查不了。

> [下一章 · 查询没执行，拒绝原因怎么回到模型手里？](../s03/README.md)

<!-- explore -->

## 如果只有一个工具，也要做调度吗？

一个永远可用、参数固定的函数可以直接调用。麻烦出现在同一条模型回复包含两次调用，第二次又在准备阶段被拒绝时。

独立的调度层为每项生成结果，具体函数专注执行。代价是多一层查找。判断工具是否真正运行，要在实现入口计数，不能在批次入口计数。

<!-- challenge -->

## 换个条件

批次中三项有两项被拒，另一项执行成功。收到了几项，真正执行了几项？

收到三项，只有一项进入工具实现。判断是否成功还要看该项返回了什么。

<!-- quiz -->

## 自测

两条指令中一条提前拒绝，一条成功执行，均正常生成结果。工具函数执行几次，产生几项结果？

- [x] 执行一次，产生两项结果
- [ ] 执行两次，产生两项结果
- [ ] 执行一次，只产生一项结果

准备阶段可以直接给出带错误的结果，不必进入具体函数。

<!-- sources -->

## 源码定位

- [agent.ts L572–575](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L572-L575) · 先交给管工具的服务
- [pipeline.ts L198–200](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L198-L200) · 用工具名找定义
- [pipeline.ts L265–268](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L265-L268) · 被拒绝的调用在这里返回
- [pipeline.ts L392–395](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L392-L395) · 最后才进入具体函数
