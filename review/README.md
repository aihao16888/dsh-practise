# 测试复盘助手

在同一个开发任务里研究工具、会话与恢复。第一次测试有失败项，第二次测试后报告被覆盖。哪些用例转为通过？哪些刚开始失败？哪些只是没再运行？

在 dsh-practise 根目录执行。默认使用合成报告和本地模拟模型，SDK 与 dsh 实际运行。环境安装见[项目入口](../README.md)。

```bash
python -m review profiles
python -m review sessions
python -m unittest discover -v
```

## 02 换 Profile，工具会怎样变？

先预测：把同一条 read 调用发给两个 Profile，结果会一样吗？在 [profiles](./__main__.py) 中固定工作区、文件和模型返回的动作，各用一个新 home。对比运行时的 request/header、模型请求的 tools，以及实际 tool/result。

| 0.3.0rc2 离线实测 | Header 和出站名称集合 | read 调用结果 |
|---|---|---|
| sdk | 相等，32 项 | 成功，编号进入下一次请求 |
| sdk-minimal | 相等，2 项，bash 和 read_image | unknown tool，未得到编号 |

这里故意让模拟模型请求清单中没有的工具。两次都能看到 tool/call，只有一次成功。工具数量随配置和版本变化，程序检查具体名称和调用结果。仍有 bash 时，不能据此断言文件被隔离。两种配置共享存储目录还可能遇到日志压缩格式不兼容，因此本实验分别建目录。

## 03 不再提供旧文件，证据从哪里来？

[主流程 sessions](./__main__.py) 只保留同一个工作区和 home。删除操作针对程序自己写入的临时 report.json，原始 XML 只读。每次启动命令都会新建临时环境，关闭命令后不留会话。

```mermaid
sequenceDiagram
    participant N as DSH Practise
    participant H as Harness
    participant M as 模型
    participant F as 临时工作区
    N->>H: 会话 A 读取第一份报告
    H->>F: 工具读取
    F-->>H: 旧编号和用例状态
    H->>M: 提供工具结果
    M-->>H: 回答旧编号
    N->>F: 移除第一份报告
    N->>H: A 追问旧编号
    H->>M: 带历史
    N->>H: 新会话 B 问相同问题
    H->>M: 无旧编号
    N->>H: 关闭 Runtime
    N->>F: 写入第二份报告
    N->>H: 启动新 Runtime 并恢复 A
    H->>M: 历史工具结果和新问题
    M-->>H: 请求读取新报告
    H->>F: 工具读取
    F-->>H: 新编号和状态
    H->>M: 提供新结果
    M-->>H: 两份报告的差异
    H-->>N: 回答和事件
```

先看 [Evidence](./evidence.py) 中的三个检查，再读模型回答。

1. 首轮与复盘轮运行 `verify_read`。新编号在本轮首次请求中缺席，随后出现在成功工具结果及后续请求中，调用 ID 必须匹配。
2. 同一句追问先交给 A，再交给新建的 B。两轮均不得调用工具，A 首次请求有旧编号，B 没有。新会话应答 UNKNOWN。检查的是这条历史有无进入模型输入。
3. 退出第一个 SDK 上下文，重新启动 dsh。随机不存在的 ID 必须报错，不能自动新建空会话。显式恢复 A 后，首次请求必须包含原工具结果的调用 ID 和旧编号。只回答出旧编号也可能来自上一轮文本，证据不够。

每轮按 sessionId 过滤根会话的 session.event，用 seq 和 type 逐项对照 RunResult.events。一轮离线样本依次得到 20、8、15、14 条，两侧顺序一致。数字仅供定位，回调和返回值共享 SDK 通知来源。尚未检查原生日志完整性、进程崩溃、并发、多用户授权和历史压缩。

## 04 用自己的报告或官方模型

可以直接比较两份来自 pytest 或 Maven Surefire 的可信 JUnit XML。参数依次为旧、新报告路径。

```bash
python -m review sessions --junit before.xml after.xml
```

[本地比较器](./reports.py) 按 classname 和 name 组合匹配，failure 或 error 计失败，skipped 计跳过，普通无上述标记的 testcase 计通过。仅适用于此约定，不推断厂商自定义状态。每份最多 5 MB，两份合计最多 100 个不同用例，空报告或同份重名报错。按模块选择单份报告，重命名用例不能自动匹配。

| 旧 → 新 | 分类 | 内置样例 |
|---|---|---|
| 失败 → 通过 | fixed | parser.test_empty |
| 通过 → 失败 | regressed | export.test_csv |
| 失败 → 失败 | persistent | auth.test_expired |
| 失败 → 跳过或缺失 | unverified | search.test_page |
| 缺失或跳过 → 失败 | no_baseline | 样例中没有 |

先在 Mac zsh 用内置样例验证官方模型。若已导出 DEEPSEEK_API_KEY，直接运行括号里的 Python 命令即可。

```zsh
(
  read -rs 'DEEPSEEK_API_KEY?DeepSeek API Key: '
  echo
  export DEEPSEEK_API_KEY
  python -m review sessions --live
)
```

在线使用 [DeepSeek 官方接口](https://api-docs.deepseek.com/guides/anthropic_api/) 的 deepseek-flash。共四次用户输入，一次输入可能触发多次计费请求。可附加 `--junit before.xml after.xml`。本地只把随机运行编号、T001 等别名与测试状态写入临时报告。用例名映射仅用于本地显示，程序不主动上传原 XML、报错堆栈或名称。工具有自身访问能力，临时工作区不提供系统沙箱。请使用无敏感资料的环境，勿提交真实报告、日志或密钥。

[离线模型](./offline.py) 从收到的工具结果重建两份快照，复用同一比较函数，验证执行机制。分类规则另用[独立期望值](../tests/test_review.py)测试。在线模式由真实模型选工具并计算差异，本地检查两份编号与五个数组，重复、漏项、顺序颠倒的报告编号都会失败。仅数组内顺序不影响结果。未配置密钥时拒绝在线执行，不会自动切回模拟。在线推理质量需单独验证。
