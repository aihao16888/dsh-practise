# s19 Agent Teams · 团队协作

## 已有人认领，为什么还不能开始？

乙任务已分给一位成员，但它需要的甲任务还没完成。同时另一位成员正在修改乙的说明。负责人、开工条件和修改依据应该分别看哪里？

## 把归属、就绪和版本分别传递

用“有人负责”推断“可以开工”，会忽略前置条件。只看任务编号提交更新，也无法表达这次修改基于哪一版。

创建时交出依赖，列表按服务返回的就绪标记筛选，更新时带上读到的版本。调用方要多保留一个版本号，具体如何判定冲突仍由服务实现决定。

## 为什么不在页面根据依赖关系自己算就绪？

页面往往只拿到一页数据，前置任务可能根本不在这一页。缺一条记录时，本地推断就可能把未知当作已完成。

这个工具直接筛选服务提供的就绪值。调用者少实现一套规则，代价是必须信任并理解服务的判断。更新时再把读到的版本传回，给服务判断冲突的依据。

## 换个条件

同一任务两人都读到第三版，后提交的人一定会被拒吗？

这段代码只证明发出了预期版本。是否拒绝旧版本，需要找到服务端的比较和写入逻辑。

## 自测

某个任务有负责人，但 ready 是 false。只查询 ready 为真的列表会返回它吗？

- [ ] 会
- [x] 不会

负责人、就绪状态和分页是独立条件。先检查这些条件，再定位任务是否丢失。

## 源码定位

- [index.ts L152–158](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/team/tool-agent-team/src/index.ts#L152-L158) · 把依赖写进创建请求
- [index.ts L192–199](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/team/tool-agent-team/src/index.ts#L192-L199) · 筛选时分清归属、状态与就绪
- [index.ts L244–252](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/team/tool-agent-team/src/index.ts#L244-L252) · 多人更新同一任务怎么办
