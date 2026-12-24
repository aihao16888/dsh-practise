# s16 Schedules · 定时任务

## 同一句定时指令，明天应该在哪段对话中执行？

今天在一个长会话里约定明早继续。如果明天需要接着原来的讨论，就得找到它。如果只想沿用当前工作目录，却要一段独立对话，该保存什么？

## 提前约定目的地，稍后再执行

只保存指令和时间，到期时就不知道交给谁。给每个预约都存整段对话又会复制很多可能根本用不到的内容。

沿用会话时只记编号，需要新会话时准备创建参数。登记与执行因此可以分开，代价是看到登记记录仍要另查实际执行情况。

## 为什么不把当前对话完整复制一份？

保留快照可以固定当时信息，但以后新增的消息不会自动同步。只保存编号又意味着届时依赖那段会话仍然可用。

这段代码让复用和新建各有明确目标。新建分支传递工作目录与预设等创建参数，未展示完整历史快照。选择时先确定未来工作是否依赖已有对话。

## 换个条件

在预约列表看到一条任务，能证明它昨晚按时运行了吗？

这里只能证明登记存在。需要另外核对触发和运行记录。

## 自测

定时任务列表里已找到周一的预约。现在能确认什么？

- [ ] 任务已经执行完毕
- [x] 预约已经登记

这里只返回调度任务定义。完成一次执行需要额外的触发和结果记录。

## 源码定位

- [index.ts L336–345](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/schedule/tool-schedule/src/index.ts#L336-L345) · 先决定工作送到哪
- [index.ts L388–392](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/schedule/tool-schedule/src/index.ts#L388-L392) · 登记时间规则和任务内容
- [index.ts L413–417](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/schedule/tool-schedule/src/index.ts#L413-L417) · 查到的是预约列表
