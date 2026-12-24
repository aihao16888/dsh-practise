# s03 Permission · 拒绝与错误

## 没有执行工具，模型怎么知道哪里出了错？

一次指令被规则拦下，另一次在查找工具时出了异常。两次都没有进入工具函数。如果只告诉模型“没结果”，它如何判断该改哪条指令？

## 让失败也能对应到原指令

直接丢掉失败的指令，会让对话中留下一次没有答复的调用。只保留一个失败标记，又无法区分主动拒绝和查找故障。

准备阶段收集原因，未取消时转成错误结果。开启批次记录后，消息带回原调用编号。统一出口便于配对，但要判断失败原因仍需读错误内容。

## 遇到拒绝，为什么不让整轮直接失败？

同一批里可能还有已成功的结果。若只抛出整批失败，后续步骤很难知道哪一项需要补救。

将可表达的错误写回原调用，模型才有机会修正参数。若是整轮已被取消，就应先识别取消信号，不能把它当成普通的可重试错误。

## 换个条件

只看到一条带错误标记的结果，能判定权限不足吗？

还缺少原因。需要对照拒绝检查和异常捕获处，两个入口都可能给出错误结果。

## 自测

想证明工具在准备阶段被拒绝，哪条证据更充分？

- [ ] 结果带有 isError
- [x] 同一次调用在第 267 行提前返回

文件读取函数先执行再报错，也能得到错误结果。要区分两条路径，查准备阶段是否提前返回。

## 源码定位

- [pipeline.ts L198–202](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L198-L202) · 留下拒绝的具体原因
- [pipeline.ts L265–268](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/pipeline.ts#L265-L268) · 在执行前结束准备
- [batch.ts L256–262](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L256-L262) · 让错误进入会话
