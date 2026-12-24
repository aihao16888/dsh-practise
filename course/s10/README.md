# s10 Message History · 消息派生

## 读过三条记录，为什么只给模型两条消息？

会话里依次有一个问题、一条空的助手内容和一个工具结果。下一次请求应该带上哪些内容？如果只记得发过两条，下一次又从哪里接着读？

## 分别记录“读到哪”和“留下了什么”

只拿消息条数当进度，读过三条却只留下两条时，下次会从第三条重新读，工具结果就可能出现两次。只记进度也不够，原文可能已被摘要替换。

会话按当前可见位置逐条转换，单独保存已处理的位置数。仅有追加时复用之前的结果，内容版本改变时从头整理。少做重复转换的代价是要同时维护缓存、进度和版本。

## 只记最后一次输出的消息编号够不够？

如果连续出现几条空助手消息，最后一次输出的位置一直没变。按它恢复时，每次都会重新扫描这些空记录。

分别缓存输出和读取位置，才能跳过已经处理但没有输出的记录。若旧位置被替换，版本号负责让这两份缓存一起失效。

## 换个条件

三条记录只产生两条消息，之后新增一条正常结果。本次需要转换几条？

版本未变只转换新增的一条。若可见内容版本变化，先清空旧缓存，再按新范围重建，不能靠数量相同决定复用。

## 自测

可见项数量不变，但原文替换成了摘要且内容版本已变化。这次如何处理缓存？

- [ ] 跳过重算
- [x] 清空后重新整理

长度一样不代表内容一样。第 577 行比较内容版本，检测发生在历史内部的变化。

## 源码定位

- [agent.ts L709–710](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L710) · 谁向会话要消息
- [index.ts L573–582](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L582) · 分清日志和可见范围
- [index.ts L586–594](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L586-L594) · 转换单条记录，再收集有效消息
- [surface.ts L140–146](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session/src/surface.ts#L140-L146) · 什么内容要跳过，什么内容要保留
- [agent.ts L717–721](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L717-L721) · 回到调用处，把列表放进请求
