# s17 Plugin Manager · 插件管理

## 包已经安装了，为什么扩展列表里没有它？

一次加入两个依赖，一个只是通用库，另一个声明自己是扩展，却不支持当前系统。若装上一个就立即改配置，下次启动可能会加载什么？

## 把安装依赖和启用扩展分成两道判断

装得上只能说明包存在。普通依赖可能根本没有扩展配置。若遇到不支持的平台才中断，先写的那部分配置也可能已留在磁盘上。

先筛选本次新增的声明，检查平台和补丁，再集中决定是否保存。有不支持项时整批跳过这次配置保存。这样避免部分更新，也会让同批合格项暂时不能随这次写入生效。

## 检查一个就写一个，和最后统一保存有什么差别？

逐个写入便于局部成功，但后来发现平台不兼容时，要决定是否撤回已经写下的部分。

统一检查后再保存避免这次把半份新名单写进去。一个不支持项也会拖住同批其他变更。这个结论只涉及扩展配置，不代表撤销已经安装的依赖。

## 换个条件

包已下载成功，为什么仍不能断言它的工具已注册？

下载、写入扩展配置、运行时加载和注册是不同阶段。此处的证据只到配置保存。

## 自测

一个新依赖没有声明 dsh.bundle，插件管理器会如何处理？

- [ ] 加入扩展清单
- [x] 按普通依赖处理

第 109–111 行提示它是普通依赖，并继续检查下一个包。

## 源码定位

- [operations.ts L106–112](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L106-L112) · 从新增依赖中查声明
- [operations.ts L113–122](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L113-L122) · 通过检查后再加入候选
- [operations.ts L123–127](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/boot/plugin-manager/src/operations.ts#L123-L127) · 判断是否真的要落盘
