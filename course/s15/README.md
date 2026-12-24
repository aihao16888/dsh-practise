# s15 Timeout · 超时与取消

## 超时设了 2 秒，为什么等了 5 秒？

第 2 秒，框架发出取消信号。工具没理会，直到第 5 秒才返回。

<!-- graphic -->

## 把到期通知和函数结束分开

计时器能改变信号，无法让任意下游代码立刻停下。仅凭时钟宣布下游已退出，会误判它是否仍在工作。

暂时把带期限的信号交给下游，等它正常返回后再决定是否改报超时，离开时恢复原信号。这样局部期限不再占用上游的信号位置，但实际等待仍取决于下游是否配合。

若上游先发出取消，不能把它自动归因于本层计时器。若下游直接抛错，正常返回后的超时检查会被跳过，清理块仍然负责恢复原信号。持续时间和实际错误原因需要分别观察。

> [继续思考 · 工作被打断，进度如何保留？](../s05/README.md)

<!-- explore -->

## 直接让计时器先返回错误可以吗？

只让等待方在期限到达时离开可以降低表面等待时间，后台操作仍可能继续写入。调用方如果马上重试，两个操作可能重叠。

合作式取消让下游有机会停止和清理，代价是退出时间依赖下游。这里还要恢复上游信号，避免局部期限污染下一次调用。

<!-- challenge -->

## 换个条件

工具两秒超时，下游五秒返回。能断定第二秒后没有写入吗？

不能。取消信号提供通知，证明没有后续影响还得看下游是否响应、是否已提交。

<!-- quiz -->

## 自测

工具没有声明超时时间，原来的取消信号如何处理？

- [x] 保留原信号
- [ ] 屏蔽外部取消

当前插件不增加计时器，原调用方的取消机制仍在。

<!-- sources -->

## 源码定位

- [index.ts L57–61](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/guard/timeout-policy/src/index.ts#L57-L61) · 先看工具定义有没有预算
- [index.ts L65–68](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/guard/timeout-policy/src/index.ts#L65-L68) · 把带期限的信号交给工具
- [index.ts L73–79](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/guard/timeout-policy/src/index.ts#L73-L79) · 区分本层超时与上游取消
