# s06 Plan Mode · 计划模式

## 刚切到计划模式，为什么这一步还在执行？

模型请求已经发出。此时按下开关，改不了这份请求里已经写好的指令。

<!-- graphic -->

## 有轮次正在进行吗

没有进行中的轮次且目标改变时，设置入口可以立即写入并注入说明。轮内选择通常先暂存，等待获准的步骤边界。如果目标已经一致，入口可以直接返回 `noop`。先选开启又在生效前选回关闭，则要区分撤回意图和重复点击。

计划模式改变协作指导。工具权限和沙箱限制由各自的机制决定。不能用开启计划模式来代替企业系统自己的访问控制。

## 把用户选择和生效时刻分开

在轮次进行中，一点击就写入会话，可能在被拒的步骤里提前生效。每次都附加说明，又会在重复选择时让模型反复读到相同消息。

先按会话记下想切换到的模式。在获准的步骤开头核对差异，变了才写，按需附说明。这样能去掉重复记录，但也意味着用户的选择可能要等到后续步骤才生效。

> [继续思考 · 指导材料很多时，怎样只取需要的部分？](../s07/README.md)

<!-- explore -->

## 为什么不在点击开关时就通知模型？

修改界面状态很快，但已发出的模型请求不会因为界面变化而改写。如果立即记作已生效，历史会暗示那一步用过新规则。

把变更落在下一次允许进入的步骤，能把状态和真正使用它的时刻对齐。代价是要区分等待生效与已经生效。

<!-- challenge -->

## 换个条件

轮内先选开启，生效前又改回原来的关闭状态，下一次获准的边界会新增模式事件吗？

目标已和记录状态一致，清除待处理选择即可。重复点击当前目标则可能在设置入口直接返回。

<!-- quiz -->

## 自测

已处于计划模式，再选一次相同模式，新增几条模式事件？

- [x] 0 条
- [ ] 1 条

在没有相反意图等待处理时，第 484 行直接返回 noop。

<!-- sources -->

## 源码定位

- [index.ts L240–246](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L240-L246) · 先取得原来的步骤决定
- [index.ts L505–517](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L505-L517) · 比对待生效与已记录状态
- [index.ts L249–252](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L249-L252) · 决定是否告诉模型
- [index.ts L480–501](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/plan/plan-mode/src/index.ts#L480-L501) · 先看选择发生在什么时候
