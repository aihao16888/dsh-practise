# s17 Plugin Manager · 插件管理

## 安装了包，为什么智能体还不能使用它？

应用需要一个新的读取能力。安装包、写入配置、装载插件、注册工具、让模型看见工具定义是不同阶段。这一课沿着配置保存走一遍，再看注册端需要做什么。

<!-- graphic -->

## 沿一个能力找到注册端

以清单工具为例。插件清单告诉装载方有哪些扩展。[清单插件](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/todo/tool-todo/src/index.ts#L155-L175)的 `apply` 再向会话投影注册表登记状态计算，向工具注册表登记 `todo_write`。查找工具时需要的是后者。安装配置保存成功只能证明完成了前面的准备，不能证明某个会话一定能调用它。

## 把安装依赖和启用扩展分成两道判断

装得上只能说明包存在。普通依赖可能根本没有扩展配置。若遇到不支持的平台才中断，先写的那部分配置也可能已留在磁盘上。

先筛选本次新增的声明，检查平台和补丁，再集中决定是否保存。有不支持项时整批跳过这次配置保存。这样避免部分更新，也会让同批合格项暂时不能随这次写入生效。

> [继续思考 · 能力来自其他服务时怎样选对连接？](../s18/README.md)

<!-- explore -->

## 检查一个就写一个，和最后统一保存有什么差别？

逐个写入便于局部成功，但后来发现平台不兼容时，要决定是否撤回已经写下的部分。

统一检查后再保存避免这次把半份新名单写进去。一个不支持项也会拖住同批其他变更。这个结论只涉及扩展配置，不代表撤销已经安装的依赖。

<!-- challenge -->

## 换个条件

包已下载成功，为什么仍不能断言它的工具已注册？

下载、写入扩展配置、运行时加载和注册是不同阶段。此处的证据只到配置保存。

<!-- quiz -->

## 自测

一个新依赖没有声明 dsh.bundle，插件管理器会如何处理？

- [ ] 加入扩展清单
- [x] 按普通依赖处理

第 109–111 行提示它是普通依赖，并继续检查下一个包。

<!-- sources -->

## 源码定位

- [operations.ts L106–112](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L106-L112) · 从新增依赖中查声明
- [operations.ts L113–122](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L113-L122) · 通过检查后再加入候选
- [operations.ts L123–127](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L123-L127) · 判断是否真的要落盘
