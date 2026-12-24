# s11 System Prompt · 系统提示

## 多个插件都能写提示，谁来决定模型先读哪段？

两段提示都希望排在第十位，一段要把变量换成实际值，另一段恰好在解释变量原本的写法。若按到达顺序直接拼接，每次看到的内容会一样吗？

<!-- graphic -->

## 把排序规则和文字处理分开

只按数字排序，顺序相同的段落还会依赖输入排列。对所有段落一律替换变量，又可能把本来要展示的变量写法改掉。

先按顺序值比较，同值再比名称。渲染时每段独立决定是否展开变量，最后清理空白。这样得到可解释的排列，仍需各段提供者约定优先级，排序也无法化解指令冲突。

把两段文字都放在第十位。名称为 a 的段落把对象变量替换成“甲”，名称为 b 的段落保留原始占位符。先写 b 再写 a，普通排序后仍是 a 在前，最后用空行连接。另有[完整提示覆盖](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L811-L814)时，拼接前的段落列表可能被整体替换。

> [继续思考 · 历史越来越长，应怎样整理旧内容？](../s12/README.md)

<!-- explore -->

## 能否只让插件自己拼接文本？

只有一个来源时直接拼字符串即可。两个插件都认为自己该排第一，顺序就取决于谁先注册，排查时也很难还原。

集中排序让相同顺序值还有名称可比较。停用和变量替换各自独立。排序解决排列可复现的问题，却不能裁决两个作者之间的指令冲突。

<!-- challenge -->

## 换个条件

关闭替换能保证一段空格原样保留吗？

不能。展开变量之后仍会裁剪两端空白和丢弃空段。关闭某一步不会绕过剩下的处理。

<!-- quiz -->

## 自测

一段非空的启用文本把 interpolate 设为 false。渲染时怎么处理？

- [ ] 删除整段
- [x] 按字面保留

开关只决定使用原文还是替换变量。停用标记和最终空白检查才控制这里的删除。

<!-- sources -->

## 源码定位

- [index.ts L307–309](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L307-L309) · 多个插件都提供文字，先放谁
- [index.ts L807–810](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L807-L810) · 在变换之后再排序
- [index.ts L354–360](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/system-prompt/src/index.ts#L354-L360) · 得到模型能读的连续文本
