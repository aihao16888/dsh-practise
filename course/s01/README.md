# s01 Agent Loop · 智能体循环

## 查到“沿用主文档”，谁接着查？

你问甲文档用了第几版。查到“第 3 版”就能交差。查到“沿用主文档”呢？同一句提问，有时查一次就够，有时还得再查。先假设有人替你查，把结果交回去，看 Harness 怎样接着走。

<!-- graphic -->

## 第二次，模型多看到了什么？

第一次，模型只拿到了问题。它给出的第一条有用信息是“请查询甲文档”。文档系统执行查询，返回“第 3 版”。

现在把这三条消息放到一起。原问题说明要查什么，查询指令说明查了哪份文档，工具结果给出版本号。模型这才有依据回答“甲文档已发布到第 3 版”。

图中从底部绕回去的线，就是 **Agent Loop** 的关键。框架把新证据带回模型，让它决定可以回答了，还是需要再查。

## 那为什么不直接显示第 3 版？

完全可以。如果页面只展示一个版本号，直接查询文档系统更简单，连第一次模型请求都能省掉。

换个返回值试试。甲的版本栏写着“沿用主文档，试制件除外”。这时先得弄清甲是不是试制件，才知道该查哪份记录。如果规则固定，写成程序就够了。如果每份文档的例外条款都不同，让模型读完条款再选下一步才有用。

<!-- loop -->

## 回到源码，找出让它再走一步的判断

在 `agent.ts` 里，先看第 569 行。模型没提出工具调用时，这一步可以完成。再看第 579 行。若工具批次没有要求结束，函数返回 `null`，外层循环就有机会带着结果进入下一步。

这个例子里，用户只提问一次，框架处理了**一轮**。模型先要查询，再给答案，走了**两步**。如果第一步因网络中断又发了一次相同请求，那叫重试，步骤数不变。

> [下一章 · 是谁把“查甲文档”变成一次真正的查询？](../s02/README.md)

<!-- explore -->

## 用循环就等于有了智能体吗？

不等于。一个程序每秒重试同一个请求也有循环，但它没有根据新证据重新选择行动。这里关键的是每次观察会改变模型可选的下一步。

如果只需沿文档中的引用一路查找，写一个能识别引用、检测重复的解析器更省钱，也更容易复现。只有下一份证据可能是说明、定义或相互矛盾的规则，需要解释后才能选工具，才值得交给模型。

## 三种选择

- 信息已给全。直接读取字段或一次回答，不必开启循环。
- 依赖可以枚举。固定工作流可以分支、递归、重试，甚至全程不用模型。循环语法本身不代表决策权交给了模型。
- 下一步需要解释。若材料指向的不是固定字段，而是一条需要理解的适用规则，允许模型依据新证据再选一步可能更合适。仍要给工具设权限，给任务设停止边界。

## 追到实现

[教学模型](loop.js)只操作内存中的文字。可以运行 node course/s01/loop.js 对照三种策略。模型选择用确定性规则代替，读取次数上限仅属于演示。

[DeepSeek Harness 的单步入口](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L329-L360)负责决定是否进入下一步。[工具结果回写](../s04/README.md)和[消息派生](../s10/README.md)补齐从执行到下一次模型请求的链路。

<!-- challenge -->

## 换个条件

把同一份结果再喂给模型一百遍，为什么不一定能完成任务？

新请求没有带来新的区分信息。可以限制总步数、识别重复调用，或在缺少关键条件时请求澄清。这里的模拟有读取上限，不能据此推断框架默认上限。

<!-- quiz -->

## 自测

版本号永远保存在同一个字段，程序有权限直接读取，用户只要数字。最小的可靠方案是什么？

- [ ] 让模型反复查到它认为可信为止
- [x] 直接读取并校验字段，必要时再用模型解释

读取位置和判断规则都已确定，程序可以独立完成。只有解释或下一步选择需要语义判断时，模型才有额外价值。

<!-- sources -->

## 源码定位

- [agent.ts L329–340](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L329-L340) · 先决定能不能进入下一步
- [agent.ts L357–360](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L357-L360) · 把这一步的状态交给外层
- [agent.ts L461–472](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L461-L472) · 组装请求，再选择模型入口
- [agent.ts L709–721](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L721) · 为什么下一步能看到新结果
- [agent.ts L566–569](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L566-L569) · 看内容的类型
- [agent.ts L572–579](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L572-L579) · 把工具结果和停止信号分开
- [agent.ts L377–383](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L377-L383) · 在退出前再看一次队列
