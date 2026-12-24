# s10 Message History · 消息派生

## 三条会话记录，为什么只发给模型两条？

中间那条只记了用量，没有正文。框架跳过它，却仍要记住自己已经读到了哪里。

<!-- graphic -->

## 读过三条，留下两条

用户先提问，助手只留下用量记录，用户又补了一句。框架读完三个位置，留下两条用户消息。下次有新记录，它从第四个位置开始读。若拿消息数当进度，就会把第三条再读一遍。

源码把这一步叫 `deriveMessages()`。它从当前可见的会话记录中整理出要交给模型的消息。

## 回到版本查询

工具返回的“第 3 版”有正文，也有对应的调用编号。它会和原问题、助手的查询指令一起进入第二次请求。请求另有 `toolHistory` 字段，单独传递工具历史。

如果旧内容被摘要替换，即使数量没有变化，内容版本也可能变化。第 577 行先做版本检查，必要时清空缓存和进度。整理好新列表，调用方才把它放进请求，交给模型。

> [回到循环 · 组装第二次请求后，什么条件会让这一轮结束？](../s01/README.md)　[回到 SDK · 应用怎样拿到最后的答复？](../s20/README.md)

<!-- explore -->

## 只记最后一次输出的消息编号够不够？

如果连续出现几条空助手消息，最后一次输出的位置一直没变。按它恢复时，每次都会重新扫描这些空记录。

分别缓存输出和读取位置，才能跳过已经处理但没有输出的记录。若旧位置被替换，版本号负责让这两份缓存一起失效。

<!-- challenge -->

## 换个条件

三条记录只产生两条消息，之后新增一条非空用户消息。本次需要转换几条？

版本未变只转换新增的一条。若可见内容版本变化，先清空旧缓存，再按新范围重建，不能靠数量相同决定复用。

<!-- quiz -->

## 自测

可见项数量不变，但原文替换成了摘要且内容版本已变化。这次如何处理缓存？

- [ ] 跳过重算
- [x] 清空后重新整理

长度一样不代表内容一样。第 577 行比较内容版本，检测发生在历史内部的变化。

<!-- sources -->

## 源码定位

- [agent.ts L709–710](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L710) · 谁向会话要消息
- [index.ts L573–582](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L582) · 分清日志和可见范围
- [index.ts L586–594](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L586-L594) · 转换单条记录，再收集有效消息
- [surface.ts L140–146](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session/src/surface.ts#L140-L146) · 什么内容要跳过，什么内容要保留
- [agent.ts L717–721](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L717-L721) · 回到调用处，把列表放进请求
