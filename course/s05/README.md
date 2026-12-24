# s05 Todo List · 待办清单

## 任务被打断，怎样知道还有哪项没做？

先核对版本，再整理差异，最后写结论。核对过程中出现一条意外提示，工作被打断。恢复时怎样区分“已经核对”和“正准备核对”？清单能保存到什么时候？

<!-- graphic -->

## 一张清单的寿命

`todo/write` 把整张清单交给会话。框架根据事件计算当前清单，这个计算出的视图叫投影。下一次写入会替换前一张清单。本轮结束时还能看到完成情况，新一轮开始时该投影回到空值。历史事件与当前显示的清单有不同的寿命。

这解释了为什么只传“刚完成的第二项”可能让其他条目消失。要保留其余项，就要提交更新后的完整清单。再考虑标题重复和同时进行中的数量检查。

## 整份清单共用一次校验结果

边读边写会留下半份清单。逐条都合法，也不代表整份合法，例如两项都标成进行中却只允许一项。

先在临时列表里处理标题和进度，再把整份清单写入所属会话。一个错误会让整批重提，换来的是这条写入路径不会留下半份有效内容。

> [继续思考 · 如果用户中途要求先做计划，何时生效？](../s06/README.md)

<!-- explore -->

## 逐项保存一定不好吗？

协作编辑器可能需要保留每一项输入，即便清单还不合法。此时草稿和正式清单可以分开。

这里提交的是一次完整状态。先检查整份列表可以判断跨项约束，例如只有一项能标为进行中。失败后需要整份重交，这和存草稿的目标不同。

<!-- challenge -->

## 换个条件

两条标题不同且分别合法，为什么仍可能失败？

禁止并行时两项都为进行中就违反了整表约束，逐条校验看不到这个冲突。

<!-- quiz -->

## 自测

同一次提交的清单中已有「A」，再加入「 A 」时会怎样？

- [ ] 自动合并两项
- [x] 拒绝这次写入

去掉两端空格后，两条文本完全一样。第二条在查重时被拦住。

<!-- sources -->

## 源码定位

- [index.ts L125–132](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L125-L132) · 先整理文字，再查重
- [index.ts L133–139](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L133-L139) · 限制同时进行的工作
- [index.ts L232–238](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L232-L238) · 明确把清单写给谁
- [index.ts L157–169](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L157-L169) · 清单什么时候清空
