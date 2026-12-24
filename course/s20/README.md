# s20 SDK Entry · SDK 入口

## 一行以斜杠开头的文字，应该执行还是交给模型？

在支持压缩命令的会话里输入 /compact，和输入 /compact 后又跟一段话，开头完全一样。框架凭什么决定哪一句要当命令？

## 只有明确识别的输入才交给命令执行器

仅凭斜杠执行会误吞普通文本。只检查名称也不够，有些内置命令对是否允许跟参数有不同要求。

先查当前会话可用的命令，再按命令各自的规则识别参数。没被接管的内容进入普通提示入口。这样保留了原文，也意味着命令拼写错误可能作为普通消息被提交。

## 为什么未知命令不直接报错？

严格报错能尽早发现拼写问题，但用户输入的也可能只是路径或文档中的原文。把所有斜杠文本当命令会误吞正常内容。

当前查询入口只接管能识别且参数匹配的内置形式。其余进入普通提示。命令选中后执行失败则另行报错，避免把同一输入再提交一次。

## 换个条件

输入一条带额外参数的压缩命令，与命令执行后报错，哪一种可能进入普通提示？

前者没有匹配无参数规则，会继续走提示路径。后者已经选中命令，执行失败不等于未识别。

## 自测

只有 plan 命令已注册，用户输入 /unknown。这个例子会进入哪一条路径？

- [x] 普通提示入口
- [ ] 命令执行器

前缀只是第一关。还要成功解析到已配置的命令，并满足参数形式。

## 源码定位

- [server.ts L401–405](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/server.ts#L401-L405) · 先拿到当前会话支持的命令
- [query-input.ts L14–26](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/query-input.ts#L14-L26) · 剥出命令名，再核对是否可用
- [server.ts L411–421](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/server.ts#L411-L421) · 命中后交给命令执行器
- [server.ts L432–437](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/sdk/server/src/server.ts#L432-L437) · 普通问题走提示入口
