# s09 Session · 会话事件

## 先告诉别人来了新消息，再写入会怎样？

监听器一收到通知就去读最后一条记录。如果通知比追加快一步，它读到的还是上一条。框架应当在哪个时刻让监听器开始工作？

## 提前确定通知对象，推迟执行回调

先通知可能读到旧内容。如果等所有写入都结束才收集名单，期间订阅关系的变化又会影响这一次通知的对象。

先收集回调，再依次追加内存日志和数据，最后才调用它们。这样安排了可见顺序，但没有保证两次写入共同回滚。第二次抛错时，第一次可能已生效。

## 为什么先收集回调，再写入，最后才通知？

如果到通知时才取名单，写入期间新增的监听器也可能收到开始订阅之前的事件。如果先发通知，又可能让旧监听器读到旧状态。

提前确定名单、推迟执行回调能定义一个可理解的顺序。但这不提供事务保证。内存追加成功后数据对象仍可能抛错。

## 换个条件

清理标记已恢复，能证明内存也回滚了吗？

不能。清理标记只标识追加阶段结束，需要找到明确的撤销逻辑才能证明已回滚。

## 自测

只知道 log.push 已执行，可以确认哪件事？

- [x] 内存日志已追加
- [ ] 重启后一定能恢复

push 更新内存数组。磁盘持久化有独立的实现和完成条件。

## 源码定位

- [index.ts L481–484](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L481-L484) · 先检查记录能否接在后面
- [index.ts L486–489](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L486-L489) · 拿到监听者名单
- [index.ts L490–498](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L490-L498) · 追加后再通知
