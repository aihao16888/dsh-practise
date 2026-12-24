# s08 Subagent · 子智能体

## 怎样把一项长调查交给子智能体？

查一份文档的版本只需一次读取。要分别追踪十份文档的修订依据时，父级还需要保留自己的问题。把一部分调查交出去，怎样区分委派成功和已经取得结论？

<!-- graphic -->

## 交付给谁，什么时候交付

父级给出调查问题和目标，框架组织参数，指定将结果交给父级。这里的 `activation` 只附带启动名称。若要据此汇总结论，还要另外观察交付内容和状态。当前选段停在启动端，不能推断哪些中间消息一定会被父级接收。

## 把谁来执行、如何启动、向谁交付分开

准备期间，名字相同的提供方可能已经被替换。继续沿用旧的准备结果，会把为旧对象选好的配置交给另一个对象。

启动前再次核对提供方，并随请求指定交付方向。启动凭据可以先返回，父级仍需另外接收成果。若提供方被替换，这次准备就要放弃。

> [继续思考 · 多份指导都要加入请求，如何排列？](../s11/README.md)

<!-- explore -->

## 能不能在父级里直接做完子任务？

任务短且和当前上下文高度相关时，直接完成省去准备与交付开销。独立探索会带回大量中间信息时，委派可以单独组织输入与交付。

委派需要约定父级、执行提供方和交付路径。拿到子任务名称只表示启动成功，要把交付与完成作为另一次观察。

<!-- challenge -->

## 换个条件

如果收到名称后父级立即汇总结果，会缺什么？

缺子任务交付的正文和成功状态。还要核对是哪一次委派的结果。

<!-- quiz -->

## 自测

收到 activation 和子任务名称后，当前有哪些证据？

- [ ] 已完成子任务
- [x] 已启动子任务

启动凭据只确认启动。最终结果需要等待子任务执行并交付。

<!-- sources -->

## 源码定位

- [index.ts L333–338](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L333-L338) · 防止准备过程中换了执行者
- [index.ts L341–348](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L341-L348) · 组装子任务需要的材料
- [index.ts L350–358](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/subagent/tool-subagent/src/index.ts#L350-L358) · 分辨启动和交付
