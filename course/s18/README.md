# s18 MCP Tools · 外部工具

## 两个系统都有 lookup，怎么调对一个？

文档库和工单库都只认 lookup。框架要让模型分得清，发给各自系统时还得用原名。

<!-- graphic -->

## 在本地标明来源，发出时使用原名

发现工具时需要区分不同连接，真正调用时连接已经选好。一个名字无法同时满足本地消歧和远端已有接口的约定。

本地用服务名和原名构造公开名，发送时保留远端声明的原名。这样服务端无须理解本地命名规则，但客户端必须一直保留来源和原始定义的对应关系。

模型选中文档库的公开名，客户端就用文档库的连接发送 lookup，并传入原始查询参数。远端只看到原名。要回查一次调用，需要同时知道选中的连接、调用编号以及返回内容。

> [继续思考 · 多个执行者共享任务时，谁可以开工？](../s19/README.md)

<!-- explore -->

## 为什么不要求远端全都改名？

如果所有服务都由同一团队维护，可以约定全局名字。但来自不同团队的服务可能都已经对外承诺了相同的方法名。

客户端用本地名称区分来源，发给各服务时遵守原有接口。这样适配成本集中在客户端，它必须保留公开名、原名和连接的对应。

<!-- challenge -->

## 换个条件

两个连接都提供 T，只知道远端请求名为 T，能还原目标吗？

需要再看选用了哪个连接。原始名称本身不携带本地前缀。

<!-- quiz -->

## 自测

在服务端看到 listTools 成功，但没有找到 callTool。能确认哪个动作？

- [x] 查询工具清单
- [ ] 执行远端工具

listTools 只是发现。真正调用需要看到对应的 callTool 和结果。

<!-- sources -->

## 源码定位

- [tools.ts L203–208](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L203-L208) · 先确认对端提供工具
- [tools.ts L155–158](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L155-L158) · 为本地调用准备可区分的名字
- [tools.ts L236–240](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L236-L240) · 真正发给服务时使用原名
