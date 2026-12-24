# s12 Compaction · 上下文压缩

## 已经收到半段摘要，能用它接替原文吗？

模型一边生成摘要一边返回文字。屏幕上已经有几行内容，连接却异常结束。若立刻把这几行交给后续步骤，最后一条关键约束可能从此不见了。

## 先检查生成是否结束，再检查有没有内容

只要收到字就接收，可能留下被截断的摘要。只看正常结束，也可能接收全是空格的一段内容。

先收齐片段并核对结束状态，再确认至少有一段有效文字。需要等到生成结束才能判断，且两道检查都无法证明摘要保留了所有事实。

## 为什么不直接删除最早的消息？

只保留最近几条成本可预测，但早期提出的约束可能在最新消息里从未重复。摘要有机会保留这些信息，也会耗费一次生成并可能遗漏细节。

把结束状态和非空文本当作最低门槛能排除截断和空白，事实完整性还需要单独核对。要严格保留的约束可以放在摘要以外独立管理。

## 换个条件

摘要写得很流畅，却漏掉单位，文本检查能发现吗？

检查只关心是否存在有效文字。它既不知道预期单位，也没有逐条对照原始约束。

## 自测

摘要包含文字但丢失了一项约束，第 146 行会怎样处理？

- [x] 通过非空检查
- [ ] 自动识别遗漏

第 146 行只检查文字是否存在。验证事实有没有保留，需要把原始约束与摘要逐项比对。

## 源码定位

- [summarizer.ts L122–128](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L122-L128) · 把原材料和任务说明放在一起
- [summarizer.ts L140–148](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L140-L148) · 先看结束状态，再看内容
- [summarizer.ts L165–170](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/compaction/compaction-basic/src/summarizer.ts#L165-L170) · 给将来的读者标明摘要范围
