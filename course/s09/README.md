# s09 Session · 会话事件

## 写进去的版本号，谁最先能读到？

工具已经查到甲为第 3 版。负责展示进度的监听器在收到通知时立即读取会话。如果通知抢在追加前面，它读到的仍是上一条指令。框架要先完成哪些事？

<!-- graphic -->

## 不是每条记录都会交给模型

工具批处理把带编号的结果封装进 `tool/result`。会话把“某一步开始”“工具已被调用”“读取返回第 3 版”分别作为事件记录，方便不同组件观察。模型需要的通常是指令和结果，运行进度可以留给界面。

把这个过程拆开看。先检查候选事件，再确定这次要通知的监听者。接着是 `log.push` 和 `data.append`。只有两次追加都正常返回，才继续通知已收集的观察者。看到通知和看到数据已持久保存需要不同的证据。

## 只让第二次追加失败

第一次数组追加已经执行，第二次抛出异常，正常通知被跳过。`finally` 会清除追加标记。这个动作允许退出当前处理阶段，并不撤回前面所有操作。主线下一站只沿正常情况继续。

> [继续思考 · 哪些会话事件真正进入了下次请求？](../s10/README.md)

<!-- explore -->

## 为什么先收集回调，再写入，最后才通知？

如果到通知时才取名单，写入期间新增的监听器也可能收到开始订阅之前的事件。如果先发通知，又可能让旧监听器读到旧状态。

提前确定名单、推迟执行回调能定义一个可理解的顺序。但这不提供事务保证。内存追加成功后数据对象仍可能抛错。

<!-- challenge -->

## 换个条件

清理标记已恢复，能证明内存也回滚了吗？

不能。清理标记只标识追加阶段结束，需要找到明确的撤销逻辑才能证明已回滚。

<!-- quiz -->

## 自测

只知道 log.push 已执行，可以确认哪件事？

- [x] 内存日志已追加
- [ ] 重启后一定能恢复

push 更新内存数组。磁盘持久化有独立的实现和完成条件。

<!-- sources -->

## 源码定位

- [index.ts L481–484](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L481-L484) · 先检查记录能否接在后面
- [index.ts L486–489](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L486-L489) · 拿到监听者名单
- [index.ts L490–498](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L490-L498) · 追加后再通知
