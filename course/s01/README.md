# s01 Agent Loop · 智能体循环

## 模型一定要用 Agent Loop 吗？

应用已经提交“甲文档的已发布版本是什么？”模型先回复“需要查版本”。如果程序在这里结束，读者只得到一句建议。谁来查，查完谁来决定有没有必要再问模型？

<!-- graphic -->

## 同一个问题，三种成本

- 用户已给出“已发布版本为第 3 版”，只需要复述时，一次回答就够。
- 已经知道文档编号、唯一数据源和输出格式时，程序直接读取即可。查完无需模型，也能展示版本。
- 如果查到的是“沿用主文档版本”，下一步还要理解引用、版本适用范围和冲突说明。依赖难以预先列完时，可以让模型看到返回材料后再决定。若规则足够明确，固定解析器仍然可用。

## 一轮、一步和一次尝试

一轮从处理一组输入开始。框架先做步骤准入，获准才可能组装请求。一次步骤可以因网络失败重试。只有工具带来了新材料并进入下一步，才会出现本例中内容不同的第二份模型请求。

把 `return` 读作“把控制权还给调用者”。工具批次返回后，第 579 行的空值让外层有机会继续。若返回完成，外层还要看队列。停止通知期间若有新输入，第二次检查可能让循环继续。

<!-- loop -->

## 最小循环

先给模型当前可见的消息和可选工具。如果它请求工具，框架先做检查，让获准的工具执行，再将结果记入会话。下一步的模型请求才能包含这些新材料。模型不会在两次调用之间自己读取文件。

如果工具批次要求收尾，单步也可以报告完成。外层还会检查有没有待处理的新消息。一次模型回复、一步和一轮因此不能画等号。请求失败后重试同一步，也和利用新结果进入下一步不同。

> [继续思考 · 模型要求读取版本，工具名怎样找到具体实现？](../s02/README.md)

<!-- explore -->

## 用循环就等于有了智能体吗？

不等于。一个程序每秒重试同一个请求也有循环，但它没有根据新证据重新选择行动。这里关键的是每次观察会改变模型可选的下一步。

如果只需沿配置中的引用一路查找，写一个能识别引用、检测重复的解析器更省钱，也更容易复现。只有下一份证据可能是说明、定义或相互矛盾的规则，需要解释后才能选工具，才值得交给模型。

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

超时值永远保存在同一个字段，程序有权限直接读取，用户只要数字。最小的可靠方案是什么？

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
