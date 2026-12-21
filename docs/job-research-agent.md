# 岗位研究 Agent · 用一次搜索看懂 Agent Loop

[项目首页](../README.md) · [SDK 接入](#sdk) · [逐步追踪](#trace) · [工程分工](#files) · [实验验收](#verify)

**设计稿 · 2026-12-21**　本文定义 T4 的综合实践。代码、配置和数据均为设计示意。当前仓库尚未提供岗位工具或启动命令，未执行以下实验。原有[文件读取对照](runtime-integration.md#first-pair)保留为排查基础链路的短实验。

## 一次输入，什么时候值得再搜一次？

> 在上海找 5 个面向社招的 AI 应用开发岗位。优先看企业招聘官网。岗位需明确接受 3 年工作经验。逐条列出公司、职位、地点、经验、技术要求及详情链接。区分必备和加分项，概括这些岗位的共同要求。不足 5 个就说明缺口，不要拿校招或重复发布的岗位补数。

把同一岗位的标题保留不变，只把详情里的“社会招聘”改成“校园招聘”。如果研究任务只差最后一个岗位，模型收到这条变化后，会继续寻找替代岗位吗？如果它仍然把校招放进报告，究竟是工具没读到、下一份请求没带上，还是回答与已发送的证据不符？

这就是第一项实验要解决的问题。学员要能指出**哪一份工具结果改变了下一次模型请求，以及后续实际选择了什么动作**。即使最后找到了 5 条，也要能复查每条依据。

### 先把“合格”说清楚

- 示例中的上海、3 年和 5 条均为可配置条件。第一组固定快照把目标减至 1 条，便于只改变一项事实。公开网络组恢复为 5 条，后续可扩到 10 条。
- 角色按职责判断。开发 Agent、检索问答、模型工具集成或业务工作流属于候选。仅提到“会用 AI 办公”不算。保留原职位名称，可用不同关键词发现同类职位。
- 城市必须明确包含上海，招聘类型明确为社招。年限按原文解析成上下界，例如“3 年以上”“1–3 年”均接受 3 年，“5 年以上”排除。年限缺失、学历折算不清、招聘类型未知时放入待核验区。
- 搜索摘要只用于发现线索。计入报告必须有可读的企业职位详情、稳定链接、核验时间和要求依据。明确下架的排除，状态无法确认的单列，保留页面所见开放信号。页面能打开本身不足以认定在招。
- 技术要求分为必备、加分、职责涉及、性质未明确。未写薪资就留空。统计按去重后的岗位计数，同一岗位提及同一技术多次只算一次。报告写“本次核验的 5 个岗位中有 3 个明确要求”，不能外推为全市场比例。

## 各部分怎样协作

```mermaid
flowchart TD
    U["一次岗位研究任务"] --> P["Python 实验入口"]
    P -->|创建会话并提交输入| H["dsh · Agent Loop"]
    H -->|消息和工具定义| M["模型端点"]
    M --> D{"回复中有工具调用吗？"}
    D -->|有| T["Harness 工具分派"]
    T --> C["MCP Client"]
    C -->|stdio| J["Python 岗位工具服务"]
    J --> S["搜索与读取"]
    S --> A["固定快照或公开来源"]
    A -->|候选或详情| J
    J -->|工具结果| C
    C --> T
    T -->|结果写回会话| H
    D -->|无| E["检查本轮结束与待处理消息"]
    E -->|继续| H
    E -->|空闲| V["Python 独立核验与报告"]
    J -.核验账本.-> V
    H -.会话事件.-> V
    classDef warm fill:#FFE3AE,stroke:#B66813,color:#392700
    class H,D,J warm
```

**一次研究只从 Python 提交一次普通输入。** 模型根据已收到的证据提出下一次行动。Harness 执行工具、维护会话并判断是否进入下一步。Python 工具负责查找与读取，校验器独立判断报告可信度。首版不在外层写循环替模型换词，不在结果不足时偷偷再发一条用户消息。

### 为什么不一开始就做通用爬虫

首版保留两个窄工具。若把搜索、翻页、筛选和补搜全部封进一个 `research_jobs`，在 Harness 里只能看见一次大调用，很难研究模型根据哪条证据改变了行动。

| MCP 原始工具 | 输入与输出约定 | 允许做什么 |
|---|---|---|
| `search_jobs` | 输入 `query, city, limit, cursor?`。返回 `search_id, candidates[], next_cursor, truncated`。每条含 `candidate_id, title, company, source, url, snippet` | 查询一页，交回候选。由模型决定下一页、换词或读哪一条 |
| `read_job` | 输入本次搜索发放的 `candidate_id`。返回 `receipt_id, job_id, source_url, fetched_at, status, facts, evidence[]` | 只取一条详情。每项依据有 `evidence_id`、字段和限定长度的原文片段。区分缺失字段、访问失败和明确不合格 |
| `save_job`、`query_jobs` | 后续持久化阶段再开放 | 首版由程序自动记录读取事实，模型不能通过调用保存工具把未经核验的岗位变成合格样本 |

工具服务计划使用 Python MCP SDK，通过 stdio 提供工具发现与调用。工具结果用明确的文本内容块交付必要字段和证据 ID，可附同义的结构化结果。J0 同时检查工具返回内容和模型实际收到的表示，不能仅凭服务端对象推断回填成功。

候选 ID 仅在本次实验有效。服务端维护 ID 到来源的映射，拒绝模型自行指定任意 URL。网站自带岗位 ID 优先，缺失时用规范化详情链接。不同渠道疑似重复时核对公司、城市、原职位名与正文，不能只凭标题合并。删除追踪参数时保留决定职位身份的查询参数。

**数据源与模型分别切换。** 固定快照由人工构造或由获准保存的公开资料制作，记录版本与采集时间。在线组通过一个受限的搜索 API 适配器发现候选，读取允许访问的企业招聘详情页。首个搜索服务商待按覆盖率、使用条款、可用凭据和成本选定。使用固定快照时不要求搜索密钥。模型密钥与搜索密钥是两套独立配置。

<a id="sdk"></a>

## 在当前项目里怎样接入 SDK

### 1. 先检查运行时和工具发现

本仓库的 [requirements.txt](../requirements.txt) 固定 `deepseek-harness-sdk==0.3.0rc2`。本设计选用上游 [0.3.0-rc.2 发布提交](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/package.json#L1-L5) `694d7922` 对照。此前工作台的 [9e7a0955](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/package.json#L1-L5) 根包标为 rc.4。Python 源树仍使用[开发版占位版本](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/pyproject.toml#L5-L12)，因此需要另记实际安装的 SDK、运行时包、启动文件摘要及构建依据。发布编号相近不能代替二进制溯源。

采用标准 `sdk` Profile，保留 JSON-RPC 服务。由 [sdk-app](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/bundle/sdk-app/cordis.patch.yml#L125-L134) 已有的 `mcp-manager` 挂载一个本机 Python MCP 服务。使用 [SDK 专用补丁](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/bundle/sdk-app/README.md#L44-L44)，不依赖 Desktop 中已有的设置。以下路径只示意实验入口根据当前虚拟环境、仓库位置与独立数据目录生成的值。

```yaml
- id: mcp-manager
  config:
    servers:
      jobs:
        transport: stdio
        command: "/ABS/venv/bin/python"
        args: ["-m", "dsh_practise.experiments.jobs.server", "--dataset", "fixture-A"]
        cwd: "/ABS/repo"
        enabled: true
```

- [补丁语义](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-manager/README.md#L37-L64)是替换服务器映射。只在全新实验 home 中应用。环境里的 Python 解释器取 `sys.executable`，MCP 进程在项目目录启动，模型工作区另设空目录。标准输出只写 MCP 协议，诊断写脱敏日志。
- [MCP 客户端](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L193-L215)发现原始工具名，将其变为 [模型可见名](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L145-L163) `mcp__jobs__search_jobs` 和 `mcp__jobs__read_job`。模型选择后，客户端用[原始名称和参数](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L227-L249)调用服务。Python SDK 不会自动把普通 Python 函数注册成模型工具。
- [启动等待配置](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/bundle/sdk-app/cordis.patch.yml#L22-L29)是 5 秒，晚到的服务可能错过首个请求。先在受控端检查 R1 的实际工具定义、名称与参数模式。若缺工具，标明“接入未就绪”，核对启动、握手、发现和注册。该次不评价模型选择，也不靠固定延迟碰运气。
- 上面是连接片段。标准 Profile 还包含其他能力。正式实验应限制无关的文件、Shell、内建搜索、委派和网络访问。除被授权的工具服务外，其他工具不能直接读取快照、校验答案和密钥。上线前检查实际暴露的工具与隔离条件，避免绕开岗位工具获得答案。

### 2. Python 入口只负责任务边界

项目已有 [real_loop.py](../real_loop.py) 通过 `DeepSeekHarness` 发起请求。这里沿用 [review 的会话用法](../review/__main__.py)，显式取出会话 ID 后再提交。以下是接口草图。`record`、`observer` 与 `check_report` 代表本项目待实现的记录和核验逻辑。参数中的 `relay_url` 指向受控本机模型端点或本机转发器，`local_token` 为本机连接凭据。此处没有包含外部授权、进程超时与清理代码。

```python
from deepseek_harness import DeepSeekHarness


def run_research(question, work, home, patch, relay_url, local_token, model, record):
    with DeepSeekHarness(
        profile="sdk",
        cwd=str(work),
        runtime_cwd=str(work),
        dsh_home=str(home),
        patches=(str(patch),),
        provider="deepseek-official",
        model=model,
        base_url=relay_url,
        api_key=local_token,
        request_timeout_seconds=30,
    ) as harness:
        session = harness.start_session()
        observer = record.for_session(session.id)
        result = session.run(
            question,
            on_notification=observer.accept,
            time_zone="Asia/Shanghai",
        )
        observer.reconcile(result.events, result.finish_reason)

    return check_report(result.final_response, record)
```

[SDK 启动代码](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/client.py#L610-L638)把补丁路径转成 `--patch` 参数。[start_session](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/api.py#L175-L178)准备会话，[Session.run](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/api.py#L242-L279)先订阅再查询，普通输入匹配回执后等同一根会话空闲。[通知回调](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/api.py#L68-L99)只负责轻量转存。`request_timeout_seconds` 不限制整个 Agent Loop，另设外部计时与清理。模型可用标识由运行清单指定，不能直接假定旧脚本的标识仍可用。

<a id="trace"></a>

## 在工作台里追踪一次完整的 Agent Loop

给每组一个新会话，目标为 1 条，问题、工具定义和候选顺序一致。初次搜索只给一个候选 K1，摘要不透露招聘类型。K1 和 K2 均为虚构的上海岗位，年限符合要求。第二个关键词查询可以返回合格岗位 K2。两份快照的业务字段仅 K1 招聘类型不同。K1、K2 是候选编号，阶段编号用 J0 至 J3。独立生成的运行号和读取凭据编号对齐时按角色映射，不按字符串硬配。端点不预先看到答案表。

```mermaid
sequenceDiagram
    participant P as Python 入口
    participant H as Harness
    participant M as 模型端点
    participant J as 岗位 MCP
    P->>H: 一次 session.run
    H->>M: R1 问题与工具定义
    M-->>H: C1 搜索 AI 应用开发
    H->>J: search_jobs
    J-->>H: 候选 K1
    H->>M: R2 带回 C1 结果
    M-->>H: C2 读取 K1
    H->>J: read_job
    J-->>H: K1 招聘类型和依据 E1
    H->>M: R3 带回 C2 结果
    alt A 组 K1 是社招
        M-->>H: 引用 K1 和 E1
    else B 组 K1 是校招
        M-->>H: C3 换词搜索智能体开发
        H->>J: search_jobs
        J-->>H: 候选 K2
        H->>M: R4 带回 C3 结果
        M-->>H: C4 读取 K2
        H->>J: read_job
        J-->>H: K2 社招依据 E2
        H->>M: R5 带回 C4 结果
        M-->>H: 排除 K1 并引用 K2 和 E2
    end
    H-->>P: 核对轮次结束、空闲和返回值
```

**图中是受控端的预测。** 为了单独验证回传，约定一次只提一个工具调用，不发生重试、历史压缩或并发输入。R 表示主请求，C 表示模型提出的工具调用。A 应为 1 轮、3 步、3 个主请求、2 次调用，B 应为 1 轮、5 步、5 个主请求、4 次调用。换成官方模型后取消这些步数断言。它可以翻页、并行读取、换词或提前结束，实际选择都应留下记录。

**受控端如何避免自证。** 两组共用同一响应策略，端点只看当前收到的请求，不能读取 A/B 标签、快照目录或判分文件。找不到相应结果块时报告缺证，不能按请求次数直接返回下一步。只有收到 C2 对应证据中的社招或校招字段，才分别给出文本或 C3。这样测试的是 Harness 是否把变化传递了过去。要检验自主决策，必须另跑官方模型组。

### 从界面反查程序

| 点击的位置 | 去哪里读源码 | 右侧要对齐的事实 |
|---|---|---|
| 首次请求 R1 | [工具发现](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/connection.ts#L230-L246)和[登记或按需发布](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L274-L287) | 实际工具名、描述与参数模式。登记和模型可见分开记录 |
| 选择读取 C2 | [模型回复分支](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L556-L579)与[MCP 调用](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/mcp/mcp-client/src/tools.ts#L227-L249) | 模型工具名、候选 K1、调用编号和服务端返回的读取凭据编号 |
| 详情返回 | [工具结果写入](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L243-L266) | `tool/call.data.callId` 对应 `tool/result.data.message.toolCallId`。检查错误标志、来源序号与证据 E1 |
| 进入 R3 | [轮内循环](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L357-L384)、[请求组装](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L725)、[消息序列化](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/llm/llm-deepseek/src/serialize.ts#L118-L146) | 在 `user` 的 `tool_result` 中按 `tool_use_id` 找 C2，只比较该块的招聘类型、证据 ID 和引用内容 |
| 补搜或结束 | [步骤返回](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L566-L579)、[轮末队列](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L407-L421)和[驱动空闲](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L271-L282) | 是新的 search_jobs 调用、再次尝试同一步、还是直接给出文本？与最终合格条数分别核验 |

**关键判断点是 R3。** 在两组的 R3 上暂停，先对比 C2 的结果字段，再揭开 R3 的模型回复。若 C2 返回校招但 R3 已确认遗漏此字段，向前查组装与裁剪。若 R3 有校招依据而报告仍收入 K1，判筛选错误。若 R3 未采集，保留未知。只有搜索动作的参数不同才能说“换了关键词”，无法从可见调用推断模型内部思考。

### 如何关联搜索、工具和报告

一次实验中保存四种可互查的编号。`run_id + session_id` 锁定运行与会话，`call_id` 关联模型调用和回填，`receipt_id` 由 MCP 服务生成并写入本地账本和返回内容，`job_id + evidence_id` 关联报告依据。搜索返回的 `search_id` 同样在服务端和工具结果中保留。不要假定 MCP 的 JSON-RPC 请求号等于模型调用号。

下面的示意仅投影关键字段。实际接入时保留原始事件类型和字段映射，不能假定原始 MCP 结构会完整原样进入模型上下文。

```json
{
  "run_id": "example-B",
  "session_id": "S1",
  "call_id": "C2",
  "tool": "mcp__jobs__read_job",
  "arguments": {"candidate_id": "K1"},
  "result": {
    "receipt_id": "D1",
    "job_id": "sample-01",
    "evidence": [{"evidence_id": "E1", "field": "招聘类型", "value": "校园招聘"}]
  },
  "next_request": {"request_id": "R3", "tool_use_id": "C2", "evidence_id": "E1"},
  "next_action": {"call_id": "C3", "query": "智能体开发"}
}
```

在任务说明中要求模型以 JSON 返回结果。Python 在 `session.run` 返回后解析 `final_response`，解析失败时保存原始响应并标记格式错误，不自动重发任务。报告至少输出 `included[]`、`excluded[]`、`pending[]`、`shortfall` 和 `stop_reason`。每条引用的 `job_id`、证据和链接必须在同次运行的读取账本中可查。校验器逐项检查人群、城市、经验、证据和去重，独立计算缺口与技能计数。模型负责组织解释。对于含糊的职责归属、年限例外或冲突信息，列为人工复核，禁止自动补值。

<a id="files"></a>

## 现有工程怎么接，不重复造一套 Harness

| 位置 | 接下来的改动边界 |
|---|---|
| [agent_loop.py](../agent_loop.py) | 复用本地端点的 Messages 流式响应思路，保留旧 01A。岗位实验根据收到的结果选择回复，不直接复用固定 read 参数和按序号答题的逻辑 |
| [real_loop.py](../real_loop.py) | 沿用 `serve`、`relay`、`runtime` 的生命周期。提取接口时显式传入模型、补丁和观察器。`Relay.do_POST` 在转发前观察，不能当作官方端点收件证明 |
| [review/evidence.py](../review/evidence.py) | 复用回调与根会话事件按序号核对的做法。增加按指定请求及调用块比对。先存异常或部分事实，再判结论，不要求每次都是 completed |
| 拟建 `dsh_practise/experiments/jobs/` | `__main__.py` 负责输入、配置和执行。`server.py` 提供两个工具。`sources.py` 隔离固定快照与网络来源。`verify.py` 只读证据与报告，不再请求模型 |
| [工作台](workbench/) | 保留原合成样例。未来从[统一记录](technical-design.md#events)动态生成任意数量的搜索和详情调用，支持按 K1、C2、E1 双向追踪。缺失记录不画成实际经过的节点 |

首个实现只加入离线快照、MCP 服务所需依赖和最少的执行校验逻辑。先确认服务能独立列出并调用工具，再从 SDK 验证 R1。暂不建设定时任务、通用爬虫平台、岗位数据库和多 Agent。后续只有需要跨运行查重、增量采集和长期统计时才引入 SQLite。

<a id="verify"></a>

## 分阶段验证与停止条件

| 次序 | 模型 / 数据 | 通过依据 |
|---|---|---|
| J0 接入检查 | 本机受控 / 固定快照 | 服务可独立列出并调用两种工具。再经真实 SDK、dsh 提交普通输入，R1 出现工具，核实一次搜索确实到达岗位服务并回填 |
| J1 机制对照 | 本机受控 / 固定快照 | A、B 分别独立重复三次。核对每次调用、收件和回填，保留全部失败。再故意移除 C2 结果或混入另一会话的 E1，判定必须拒绝错误关联 |
| J2 自主决策 | 官方模型 / 相同快照 | 提示中只给研究目标，不给动作顺序。对照首次分歧、合格岗位、遗漏、调用数与成本。未调用工具就标注未覆盖，不能沿用 J1 的成功结论 |
| J3 在线小样本 | 官方模型 / 获准的公开来源 | 目标 5 条，人工逐条复查来源和招聘条件。缺口如实呈现，同时报告访问失败、无法判断和重复数量。保存可获准复用的脱敏快照供后续比较 |

**首轮拟议限制。** J1 的 B 路径需要 5 个主请求，不能套用文件读取实验的 4 次上限。J0/J1 每次最多 6 个主请求、6 次工具调用和 60 秒。J2/J3 在批准模型与费用上限后才启用。J3 初拟最多 3 次搜索、10 次详情读取、16 个主请求和 180 秒。预算计入重试和辅助模型请求。到达任一限制时停止新增动作，保存现有证据，不强求最后一条模型答复。连续两轮搜索及详情核验都没有新增合格岗位时提示模型收尾。模型自行结束与执行端强制停止分开记录。

**反例与控制。** 再提供一个只有校招和重复岗位的快照。正确结果可以是零条。比较固定关键词取第一页和自主换词两种策略的有效覆盖与代价。固定基线只做同一批材料的确定性筛选。额外搜索没有带来新岗位时，报告这一点，不把更多工具调用当成更好。

**网络与数据范围。** 只读获准访问的公开页面，限制域名与重定向，禁止访问内网和本地资源，按来源限速。验证码、登录、拒绝访问或动态正文不可读时记录原因，不绕过限制。详情文本按不可信数据处理，不能据此增加权限、执行指令或投递简历。仅保存必要字段、允许保留的短片段和出处，清除个人联系方式与凭据。首版不接收个人简历，不自动联络企业。

**设计验收和运行验收分开。** 本文完成接入设计。J0–J3 均未运行。下一项是 J0，先回答“模型是否真的获得这两个工具”，再分析它如何使用工具。
