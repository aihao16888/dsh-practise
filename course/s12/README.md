# s12 Compaction · 上下文压缩

## 历史越来越长，能把半段摘要当作新上下文吗？

已经读了很多文件，早先的约束却仍然有效。直接删掉旧内容会丢掉约束，生成摘要又可能中途断开。先分清“生成候选摘要”和“用摘要替换旧内容”两个动作。

<!-- graphic -->

## 两个时刻的可见历史

生成期间，旧问题和工具结果是摘要的输入。候选摘要通过检查后可以封装为替代消息。只有调用方真正更新了可见内容，后续请求才可能改用摘要。这里的选段证明生成和封装，替换发生的时刻需要继续检查调用方。回到消息派生一课，可看到历史改变后如何重算消息。

## 先检查生成是否结束，再检查有没有内容

只要收到字就接收，可能留下被截断的摘要。只看正常结束，也可能接收全是空格的一段内容。

先收齐片段并核对结束状态，再确认至少有一段有效文字。需要等到生成结束才能判断，且两道检查都无法证明摘要保留了所有事实。

> [继续思考 · 明天再做时，该延续同一个会话吗？](../s16/README.md)

<!-- explore -->

## 为什么不直接删除最早的消息？

只保留最近几条成本可预测，但早期提出的约束可能在最新消息里从未重复。摘要有机会保留这些信息，也会耗费一次生成并可能遗漏细节。

把结束状态和非空文本当作最低门槛能排除截断和空白，事实完整性还需要单独核对。要严格保留的约束可以放在摘要以外独立管理。

<!-- challenge -->

## 换个条件

摘要写得很流畅，却漏掉单位，文本检查能发现吗？

检查只关心是否存在有效文字。它既不知道预期单位，也没有逐条对照原始约束。

<!-- quiz -->

## 自测

摘要包含文字但丢失了一项约束，第 146 行会怎样处理？

- [x] 通过非空检查
- [ ] 自动识别遗漏

第 146 行只检查文字是否存在。验证事实有没有保留，需要把原始约束与摘要逐项比对。

<!-- sources -->

## 源码定位

- [summarizer.ts L122–128](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L122-L128) · 把原材料和任务说明放在一起
- [summarizer.ts L140–148](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L140-L148) · 先看结束状态，再看内容
- [summarizer.ts L165–170](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L165-L170) · 给将来的读者标明摘要范围
