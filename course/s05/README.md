# s05 Todo List · 待办清单

## 最后一项填错了，前两项要不要先保存？

一份清单里依次写着“核对”“整理”“ 核对 ”。若前两项已经保存，到第三项才发现重复，下一次读到的清单究竟算哪一版？

## 整份清单共用一次校验结果

边读边写会留下半份清单。逐条都合法，也不代表整份合法，例如两项都标成进行中却只允许一项。

先在临时列表里处理标题和进度，再把整份清单写入所属会话。一个错误会让整批重提，换来的是这条写入路径不会留下半份有效内容。

## 逐项保存一定不好吗？

协作编辑器可能需要保留每一项输入，即便清单还不合法。此时草稿和正式清单可以分开。

这里提交的是一次完整状态。先检查整份列表可以判断跨项约束，例如只有一项能标为进行中。失败后需要整份重交，这和存草稿的目标不同。

## 换个条件

两条标题不同且分别合法，为什么仍可能失败？

禁止并行时两项都为进行中就违反了整表约束，逐条校验看不到这个冲突。

## 自测

同一次提交的清单中已有「A」，再加入「 A 」时会怎样？

- [ ] 自动合并两项
- [x] 拒绝这次写入

去掉两端空格后，两条文本完全一样。第二条在查重时被拦住。

## 源码定位

- [index.ts L125–132](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L125-L132) · 先整理文字，再查重
- [index.ts L133–139](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L133-L139) · 限制同时进行的工作
- [index.ts L232–238](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L232-L238) · 明确把清单写给谁
