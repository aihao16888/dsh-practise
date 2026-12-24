# s02 Tool Use · 工具调用

## 看到了工具调用，为什么工具可能一次也没运行？

模型交来两条指令，其中一条能执行，另一条被拒绝。负责接收指令的地方和真正动手的地方，哪个才该计入执行次数？

## 把统一检查放在具体操作之前

如果收到指令就立即调用函数，每个工具都得自己处理查找、拒绝和取消。一个工具漏掉检查，就可能在拒绝之前已经产生影响。

调度服务先收整批指令，逐项准备。被拒的一项能直接交回结果。代价是多了一层调用，所以统计具体执行次数要看进入工具函数的那一行。

## 如果只有一个工具，也要做调度吗？

一个永远可用、参数固定的函数可以直接调用。麻烦出现在同一条模型回复包含两次调用，第二次又在准备阶段被拒绝时。

独立的调度层为每项生成结果，具体函数专注执行。代价是多一层查找。判断工具是否真正运行，要在实现入口计数，不能在批次入口计数。

## 换个条件

批次中三项有两项被拒，另一项执行成功。收到了几项，真正执行了几项？

收到三项，只有一项进入工具实现。判断是否成功还要看该项返回了什么。

## 自测

已经进入 tools.execute。在哪一行才会实际调用具体工具？

- [ ] 第 267 行
- [x] 第 394 行

第 267 行会把准备阶段的错误提前交还。只有第 394 行才调用单个工具。查日志时还要确认两条记录属于同一次调用。

## 源码定位

- [agent.ts L572–575](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L572-L575) · 先交给管工具的服务
- [pipeline.ts L198–200](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L198-L200) · 用工具名找定义
- [pipeline.ts L265–268](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L265-L268) · 被拒绝的调用在这里返回
- [pipeline.ts L392–395](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L392-L395) · 最后才进入具体函数
