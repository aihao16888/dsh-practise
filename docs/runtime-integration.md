# Python SDK 实验工程设计 · P2.3

[项目首页](../README.md) · [产品设计](product-design.md) · [技术设计](technical-design.md) · [首组验证](#first-pair) · [交付条件](#handoff)

**状态**　现有代码已提供文件读取、模型请求观察和会话恢复实验。下文提出的统一采集、T4 新对照和跨项目交付尚未实施。先在本仓库用 Python 独立验证机制，现有命令继续可用。

## 从哪段代码看起

先打开 [agent_loop.py](../agent_loop.py)，按 `run_case → Endpoint.reply → check_case` 阅读。Python 只提交一次任务。若第一次模型回复提出工具调用，谁发起第二次模型请求？在本地端点中找不到主动请求下一步的代码。它只响应收到的 POST。

到官方源码中读 [step 处理模型回复](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L556-L579)。普通工具批次执行完且未要求结束时，`step` 返回 `null`。[轮内循环](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L330-L384)随后进入下一步的准备检查。[请求组装](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L709-L725)从会话取出消息。现在有了一个可以检验的预测，下一份请求应当带着刚刚返回的工具结果。

### 三个观察位置

```mermaid
sequenceDiagram
    participant P as Python 实验入口
    participant H as SDK 与 dsh
    participant F as 文件工具
    participant E as 本地受控端点
    P->>H: 提交一次输入并监听根会话
    H->>E: R1 提供工具定义
    E-->>H: C1 请求读取指定行
    H-->>P: tool/call 记录参数
    H->>F: 校验并执行读取
    F-->>H: 返回本次选择的行
    H-->>P: tool/result 记录结果
    H->>E: R2 检查 C1 对应的结果块
    E-->>H: 给出受控答复
    H-->>P: 结束事件与 SDK 返回值
```

图是第一组实验的预测。① Python 端告诉我们会话记了什么。② 受控端点独立证明它收到了什么。③ 需要解释两者的差异时，在匹配版本的运行时观察消息组装与序列化。只有前两处证据时，可以说明结果到达了端点，不能据此声称测到了内部函数的耗时。

## 现有代码怎样复用

| 位置 | 可以沿用 | 接下来要处理的差异 |
|---|---|---|
| [agent_loop.py](../agent_loop.py) | 一次 `harness.run`、临时工作区、真实工具、本地流式响应和四条行为对照 | `Endpoint.reply` 依赖 versions.json 和固定回复。保留原例，下一组把材料、工具参数、回复条件交给实验定义。现有 `trace` 在内存中保存完整请求，不能直接导出 |
| [real_loop.py](../real_loop.py) | `serve` 管理服务生命周期，`relay` 切换本地与官方端点，`runtime` 创建 SDK | `Relay.do_POST` 在转发前调用 `observe`。它只证明中转站收到请求。受控端点需单独记收件，官方组不推断服务端内部处理 |
| [review/evidence.py](../review/evidence.py) | 根会话回调与返回事件按序号对照，按调用编号核对结果 | `Evidence.run` 要求正常结束，`verify_read` 在后续所有请求中查找标记。失败实验要先保留事实，再判预期。T4 首组限定紧接着的 R2 和指定调用 |
| [review/__main__.py](../review/__main__.py) 与 [reports.py](../review/reports.py) | 用相同报告切换配置、恢复会话，用本地规则独立验算答案 | 报告差异属于该任务，保持在 review 中。通用采集器无需了解 JUnit |
| [test_real_loop.py](../tests/test_real_loop.py) 与 [test_review.py](../tests/test_review.py) | 既有通信、证据和报告测试 | 补充记录缺失、重复、串会话和版本不匹配的反例，避免把采集缺陷当作模型行为 |

### 如何接入下一组实验

先保留本地命令行入口。抽取共享代码时，让实验定义提供材料、一次输入、响应策略及检查项，执行端只负责创建隔离环境、启动 SDK、订阅通知和清理。判定函数读取已采集的数据，离线重新判定不应再次调用模型。只有出现第二个使用方时才提取共享模块。

| 输入或输出 | 最小内容 | 约束 |
|---|---|---|
| 实验定义 | 专题、变体、材料版本、请求限制、受控或官方模式 | 默认本地，明确选择在线模式才允许使用官方密钥。受控响应只规定模型返回什么，不能在 Python 中模拟 SDK 事件或主动推动下一步 |
| 运行清单 | 运行号、配对号、Python、SDK、实际 dsh、提供方、模型、Profile、配置、构建与采集版本 | [依赖](../requirements.txt)锁定 SDK 0.3.0rc2。须另记运行时来源与可执行文件摘要，缺构建依据时只报告发行版行为 |
| 事件时间线 | 来源、事件号、会话、轮、步、尝试、请求号、调用号、结果摘要、时间及所属时钟 | 根会话回调和返回事件只计一次。工具调用、重试和 POST 各自编号。无法匹配的字段保留未知 |
| 逐项结论 | 问题、预期、实际、证据编号、状态、缺失项 | 单独报告工具是否成功、结果是否到达和答案是否正确。超时或异常也保留已观测部分 |

这些是逻辑数据，不要求每次创建三个文件。原始请求仅在必要时于本地内存中比较，导出仅保留白名单字段。屏蔽凭据、原始文本、用户路径和原始思考内容。临时目录不能替代权限隔离。

<a id="first-pair"></a>

## 第一组待实施的验证 · T4 工具结果回传

任务是确认无水印 PDF 能否免费导出。新建合成文件 `help.txt`，第一行写“可免费创建”，第二行写“只有带水印 PDF 可免费导出”。每行附一个随机标记。配对实验共用材料，初始请求不得包含标记或结论。使用全新会话和独立工作区。

| 观察位置 | T4-B 读两行 | T4-W 仅读一行 |
|---|---|---|
| R1 返回的调用 | C1 调用 read，offset=1，limit=2 | 只改 limit=1 |
| SDK 中 C1 的结果 | 两行与两个标记 | 只有第一行及其标记 |
| 受控端收到的 R2 | C1 对应的结果块含第二行原文和标记 | 同一位置仅含第一行，第二行标记也未从其他位置泄露 |
| 受控回答 | 引用第二行说明限制 | 说明缺少导出依据 |

两组预期都是一轮、两步、两次主请求。计数相同，依据不同。此处的 T4-B 与原 01A 的 B 是不同实验，不能拿旧记录补齐新表。

**怎样验收**　先用运行号和会话确定范围，再将 `tool/call` 的 `data.callId` 与 `tool/result` 的 `data.message.toolCallId` 配对。按 [Messages 序列化逻辑](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/llm/llm-deepseek/src/serialize.ts#L118-L146)核对 R2 中 `user` 角色下的 `tool_result.tool_use_id`。逐行核对内容和错误标志。不能把回答中碰巧出现的标记算成回传成功。

- 两次工具结果已经不同，且 R2 分别匹配，说明差异出在读取范围。
- 工具返回两行，完整 R2 却缺第二行，保留反例，继续查可见历史与序列化。
- R2 收件记录缺失，标为证据不足。重复一条事件不能增加计数，把另一会话相同编号的结果拼入必须拒绝。
- 受控端只验证运行机制。后续官方模型组让模型自行选择是否读取，另行评估答案。若模型直接回答，本次没有覆盖工具路径。

<a id="handoff"></a>

## 什么时候同步到 AI Agent Builder

本文的 B/W 用来排查基础文件读取。综合实践使用[岗位研究 Agent](job-research-agent.md#sdk)的内置网页工具，先在本机核对 C2 与 R3，再用官方服务。后续可用相同采集方式比较网络重试与工具改参、同轮追加与新开一轮。每组独立验收。

1. 能从固定提交在干净环境复现。每种受控条件计划重复三次，记录差异及失败，不挑选单次成功结果。
2. 脱敏时间线可以离线重判，缺失、重复与跨会话样本能被识别。源码预测和实测事件在展示数据中可以区分。
3. 同步时选择已验收的 Python 模块、测试、版本说明和脱敏回放样本。先检查目标网站的接入方式，再决定如何启动服务。命令行验证可独立完成。工作台如何逐步接入同一份记录，见[技术设计](technical-design.md#events)。
