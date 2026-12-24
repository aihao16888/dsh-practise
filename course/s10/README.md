# s10 Message History · 消息派生

## 第二次请求为什么能看到第 3 版？

甲的版本号已经写入会话。模型只能依据本次交给它的材料作答。如果把第一份请求原样再发一次，它仍然缺少答案。会话里的哪些记录能变成消息？

<!-- graphic -->

## 把 deriveMessages 拆成两个词

`derive` 是“根据已有内容整理出来”，`messages` 是“要交给模型的消息”。会话先选出当前仍可见的事件位置，再把这些位置上的记录逐个转换。它不在这里调用模型，也不去文档系统重新取值。

第一次请求里，和问题有关的只有用户提问。第二次请求里，除了原问题还多了助手发出的读取指令、与它编号一致的工具结果。这时模型才有证据说“第 3 版”。请求还单独携带 `toolHistory`，不能用工具历史字段替代对话消息。

## 为什么要记两种数量

再看一段独立的局部历史。三处可见位置依次存有用户问题、空的助手消息和新的用户补充。中间那条只记用量，没有内容。转换后只有两条消息，处理进度已经前进三格。再增加一条时从第四格开始。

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
