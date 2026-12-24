# s04 Tool Results · 结果回写

## 同一个工具调用两次，后发先回怎么办？

先读甲，再读乙，乙却先返回。两次都叫“读取”，按返回顺序会把乙的内容交给甲。哪条信息能让结果找回自己的请求？

## 配对和回查需要两个坐标

按名字配对分不清两次读取，按先后配对依赖完成顺序。即使知道答案属于甲，也不一定知道该回到日志的哪一条查看原参数。

调用编号随结果走，记录位置指向会话中那次尝试。保留两者便于分别查对话和查日志，但批次关闭日志时就没有这条登记位置。

## 能不能只靠队列顺序配对？

严格串行且每次都有且仅有一个返回时，顺序可以工作。只要允许并发完成或部分失败，这个前提就可能消失。

稳定编号解除了请求顺序和完成顺序的绑定。事件位置则适合定位原始参数。它们用途不同，调换顺序不该改变编号归属。

## 换个条件

已知一项结果来自日志位置 7，是否说明它是第七个工具调用？

不能。事件日志还包含消息和步骤等记录。位置用于回查具体事件，调用编号才把两端连接起来。

## 自测

两个调用指向同一工具，结果消息通过什么标识关联原调用？

- [x] 调用编号
- [ ] 工具名

名字标识能力。编号标识这一次使用能力的请求。

## 源码定位

- [batch.ts L243–249](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L243-L249) · 登记一次尝试
- [batch.ts L253–265](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L253-L265) · 封装结果消息
- [surface.ts L140–146](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session/src/surface.ts#L140-L146) · 提取要给模型看的内容
