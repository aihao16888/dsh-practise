# s04 Tool Results · 结果回写

## 乙先读完，为什么甲的结果先写入？

模型按甲、乙顺序提出两次版本查询。假设两次查询都允许并发，乙先完成，甲尚未返回。此时在会话里能看到几条本批的结果？

<!-- graphic -->

## 两个格子，一个提交位置

想象一张按模型原顺序排好的表。每次读取都知道自己的位置。乙完成时把第 7 版放进第二格。负责提交的人只检查第一格，发现还是空的，就先离开。此时业务服务已经返回一项，会话中本批的结果仍是零项。

等甲带着第 3 版回来，第一格有值，便可以连续提交甲和乙。代价是慢的甲让已经完成的乙多等了一会儿。这里假定两项正常完成、批次启用日志且均没有被取消。

## 三件容易混淆的事

- 槽位决定本批先交哪一项。先完成和先提交可以不同。
- `callId` 标明答案属于哪一次调用。即便两个工具名相同，甲乙的编号仍不同。
- `sourceEventSeqs` 让记录能回查对应的调用事件。它和模型拿到的编号用途不同。

切到模拟，停在“等待甲的结果”。再向前走两步，注意哪个动作只填格子，哪个动作开始提交。

> [继续思考 · 批次决定提交，观察者何时能读到它？](../s09/README.md)

<!-- explore -->

## 能不能只靠队列顺序配对？

严格串行且每次都有且仅有一个返回时，顺序可以工作。只要允许并发完成或部分失败，这个前提就可能消失。

稳定编号解除了请求顺序和完成顺序的绑定。事件位置则适合定位原始参数。它们用途不同，调换顺序不该改变编号归属。

<!-- challenge -->

## 换个条件

已知一项结果来自日志位置 7，是否说明它是第七个工具调用？

不能。事件日志还包含消息和步骤等记录。位置用于回查具体事件，调用编号才把两端连接起来。

<!-- quiz -->

## 自测

两项均允许并行。乙已填入第二格，甲还没返回。现在可提交几个结果？

- [x] 零个
- [ ] 一个
- [ ] 两个

提交从第一项开始逐格检查。第一格为空时停止，不越过甲去提交乙。

<!-- sources -->

## 源码定位

- [batch.ts L243–249](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L243-L249) · 登记一次尝试
- [batch.ts L253–265](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L253-L265) · 封装结果消息
- [surface.ts L140–146](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session/src/surface.ts#L140-L146) · 提取要给模型看的内容
- [batch.ts L138–149](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L138-L149) · 前一格还没准备好，先等它
- [batch.ts L161–168](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L161-L168) · 按原始位置存放结果
