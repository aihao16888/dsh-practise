# s08 Subagent · 子智能体

## 子任务已启动，父任务能把它当成答案吗？

父任务发出委派，马上收到了一个名称。此时子任务可能只完成了启动。若把这个名称当作工作成果，父任务下一步会缺少什么？

## 把谁来执行、如何启动、向谁交付分开

准备期间，名字相同的提供方可能已经被替换。继续沿用旧的准备结果，会把为旧对象选好的配置交给另一个对象。

启动前再次核对提供方，并随请求指定交付方向。启动凭据可以先返回，父级仍需另外接收成果。若提供方被替换，这次准备就要放弃。

## 能不能在父级里直接做完子任务？

任务短且和当前上下文高度相关时，直接完成省去准备与交付开销。独立探索会带回大量中间信息时，委派可以单独组织输入与交付。

委派需要约定父级、执行提供方和交付路径。拿到子任务名称只表示启动成功，要把交付与完成作为另一次观察。

## 换个条件

如果收到名称后父级立即汇总结果，会缺什么？

缺子任务交付的正文和成功状态。还要核对是哪一次委派的结果。

## 自测

收到 activation 和子任务名称后，当前有哪些证据？

- [ ] 已完成子任务
- [x] 已启动子任务

启动凭据只确认启动。最终结果需要等待子任务执行并交付。

## 源码定位

- [index.ts L333–338](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L333-L338) · 防止准备过程中换了执行者
- [index.ts L341–348](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L341-L348) · 组装子任务需要的材料
- [index.ts L350–358](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L350-L358) · 分辨启动和交付
