# 岗位研究 Agent · 追踪一次搜索如何变成多次模型请求

[项目首页](../README.md) · [接入源码](#sdk) · [对照结果](#trace) · [工程分工](#files) · [验收边界](#verify)

**2026-12-22 · T4 实践第一阶段**　Python SDK、配套运行时和内置网页工具已经通过本地对照。官方模型、Search API 和 Fetch API 尚未联网实测。整个实验只需要仓库现有依赖。OpenCLI 留在本地研究阶段，[原 MCP 方案](https://github.com/aihao16888/dsh-practise/blob/ebdecb3e1fc452ae520609113f5d58e655662bec/docs/job-research-agent.md)保留备查。

## 一次输入，什么时候值得再搜一次？

> 在深圳找 5 个面向社招的 AI 应用工程师岗位。优先看企业招聘官网。岗位最低经验要求低于 5 年，包含 1–3 年和 3–5 年。逐条列出公司、职位、地点、经验、技术要求及详情链接。区分必备和加分项，概括这些岗位的共同要求。不足 5 个就说明缺口，不要拿校招或重复发布的岗位补数。

把同一岗位的标题保留不变，只把详情里的“社会招聘”改成“校园招聘”。如果研究任务只差最后一个岗位，模型收到这条变化后，会继续寻找替代岗位吗？如果它仍然把校招放进报告，究竟是工具没读到、下一份请求没带上，还是回答与已发送的证据不符？

这就是第一项实验要解决的问题。学员要能指出**哪一份工具结果改变了下一次模型请求，以及后续实际选择了什么动作**。即使最后找到了 5 条，也要能复查每条依据。

<a id="page"></a>

## 在 Mac 上用页面搜索

1. 在 Finder 里打开包含本次更新的本地仓库，双击根目录的 [Start-Jobs.command](../Start-Jobs.command)。首次运行会创建或复用项目的 `.venv`，按需安装依赖。推荐 Python 3.12。保留终端窗口，浏览器会自动打开本机页面。若没有自动打开，复制窗口里显示的本机地址到浏览器。已装好依赖也可用 `python -m jobs.web` 启动。
2. **先试一下**。依次点击「A · 首条社招」和「B · 首条校招」，看首条校招被排除后怎样补搜。两组都向 SDK 提交输入框中的任务，固定目标 1 个。模拟端按预设规则返回虚构岗位，不根据输入更换数据。任务文字改变时重新配对，不收费。
3. **搜索真实岗位**。在工作台直接输入多行任务，选择期望岗位数，城市固定深圳。按最低年限筛选，1–3 年与 3–5 年都可以，5 年起排除。点「联网运行」，核对条件和调用上限后确认。优先读取启动进程的 `DEEPSEEK_API_KEY`，其次读取项目根目录已被 Git 忽略的 `.env` 中同名变量，均未找到才会在 Mac 弹窗中询问本次密钥。只在终端的某个会话中导出变量时，Finder 启动的程序可能看不到它。取消输入不会发起请求。密钥不经过网页，也不写入运行记录。其他系统需先在启动环境配置密钥。仅输入公开岗位条件，联网调用可能产生费用。
4. **读结果**。期望岗位数对应 `target`，表示希望最后筛出的岗位数，范围 1 到 5。例如期望 5 个、入选 3 个，页面就显示还差 2 个。详情原文和岗位地点字段都须包含“深圳”，否则移到待核验。打开招聘原文复核年限、工作地点和在招状态。请求失败或证据不完整时页面会显示原因，不能据此断言没有岗位。
5. **查进度**。页面展示实际发起的搜索、详情读取次数。结束后可查看模型请求数和本地记录路径。每个服务实例同时只运行一次。关闭网页不会取消已提交的搜索，刷新前请等它完成。用终端的 Ctrl+C 退出服务。

[页面服务](../jobs/web.py) 只监听本机，使用同源请求和独立的随机端口，提供本次搜索的进度和结果。[主界面](../frontend/)直接回放本次运行。工具栏的[教学示例](../frontend/examples/)使用合成数据。命令行的联网默认值沿用 5 个，页面为了首次试跑默认 1 个。

<a id="replay"></a>

## 搜完后怎样研究 Agent Loop

**先看执行过程。** 选择一个调用后，依次点「提交任务」「工具调用」「写入结果」「请求回填」「后续动作」，查看这次运行的记录与官方源码链接。阶段说明依据固定版本源码，运行数据来自 SDK 事件和本地转发器。请求表按相邻两次请求区分新增、沿用和未再携带的结果编号。

**从一条岗位回到一次调用。** 在「入选」或「已排除」中点「查看工具调用」。页面定位到匹配的 `web_fetch`，显示输入链接、命中的招聘类型、报告引文和分组。没有成功读取详情时可回到发现该链接的 `web_search`。切换左侧调用，比较关键词、候选链接和读取动作。

**沿调用编号检查回填。** 在「每次模型请求带了哪些工具结果」中点击调用编号。高亮行表示首次出现该结果的出站请求。只有“已回填”才说明调用名、参数、内容摘要及错误位匹配。只看到请求编号不足以证明内容一致。R3 里仍有 C1 是因为请求携带历史上下文。判断是否再次搜索要看有没有新的 `web_search` 调用。

**自己做一次对照。** 先跑 A，再跑 B，保留当前页面。观察两次第一个 `web_fetch`，在 R3 核对 C2。A 的详情含“社会招聘”，受控模型返回报告。B 的详情含“校园招聘”，受控模型发起 C3，改搜“深圳 智能体开发工程师”。上方比较栏只会显示本页实际跑过的组。再用联网结果做同样的观察，注意并行调用、请求重试都可能改变顺序。记录可以证明先后关系，无法证明官方模型为什么做出某个选择。

**无需再付费。** 点击「打开本地 trace.json」，选取 `runs/jobs/` 下对应任务的文件。页面在浏览器内读取已有分组与调用记录，不上传文件或再次查询。旧记录沿用运行时的筛选条件。回放不重新核验记录的真实性。

## 命令行对照实验（可选）

在 [test 分支的项目根目录](../README.md#mac-setup)安装好依赖后，先执行下面的命令。它创建两个独立会话，每个会话只提交一次任务。两次看到的第一个岗位只有招聘类型不同。全部外部服务由本机代答，网址和公司均为虚构。

```bash
.venv/bin/python -m jobs
```

打开终端最后打印的两份 `trace.json` 文件。先比较 `calls[1]` 中的 `terms` 和 `request`，再看有没有第三个工具调用。想核对实际发送的证据，查看 `requests[2].results.C2`，数组索引从 0 开始。文件放在 `runs/jobs/`，已排除出 Git。

### 使用官方模型查询公开岗位

以下命令会使用收费服务。建议第一次将目标设为 1。Mac 默认 zsh 可在本地隐藏输入密钥，不把密钥写在命令或仓库里。

```zsh
(
  read -rs "DEEPSEEK_API_KEY?DeepSeek API Key: "
  echo
  export DEEPSEEK_API_KEY
  .venv/bin/python -m jobs --live --city 深圳 --target 1
)
```

已在本机环境中配置密钥时，可以直接执行 `.venv/bin/python -m jobs --live`。长期使用可在仓库根目录 `.env` 写 `DEEPSEEK_API_KEY=sk-...`（已排除出 Git），入口会先读环境变量，缺失时再读该文件。默认城市深圳、最低经验要求低于 5 年、5 个岗位。命令行可用 `--years 3` 单独切换为“明确接受 3 年”的旧口径。`--role` 默认“AI 应用工程师”，`--target` 接受 1 至 5，`--model` 默认 `deepseek-flash`。密钥须能访问对话及 [Search 和 Fetch API](https://api-docs.deepseek.com/guides/search/)。模型可用不等于两种网页服务都可用。只研究公开招聘信息，不使用个人账号，不自动投递。

<a id="sdk"></a>

## 谁在执行这次任务

```mermaid
flowchart TD
    P["Python 提交一次任务"] --> H["Harness 会话与 Agent Loop"]
    H --> M["请求模型"]
    M --> D{"模型返回的动作"}
    D -->|查询关键词| S["web_search"]
    D -->|读取候选链接| F["web_fetch"]
    S --> A["Search API"]
    F --> B["Fetch API"]
    A --> T["写入工具结果"]
    B --> T
    T --> H
    D -->|文本| E{"轮次完成且会话空闲"}
    E -->|否| H
    E -->|是| V["Python 核对调用和报告引文"]
    classDef warm fill:#FFE2A8,stroke:#B76812,color:#432500
    class H,T,D warm
```

在 [run](../jobs/runner.py) 找到唯一的 `session.run`。问题、目标和预算都来自 `task`。外层 Python 不替模型换关键词。Harness 的 [SDK 启动代码](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/client.py#L610-L638) 传入 [web.yml](../jobs/web.yml)，[Session.run](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/python/sdk/src/deepseek_harness/api.py#L242-L279) 订阅通知、提交问题、等待会话空闲。[官方基础配置](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/bundle/base/cordis.patch.yml#L490-L535) 提供网页工具。实验显式指定 `deepseek-search-api` 和 `deepseek-fetch-api`，关掉 Bash、文件、任务调度等无关能力。发现工具清单有变化，转发器会拒绝请求。

本机转发器只接收持有本次临时令牌的请求。对话发往 `/anthropic/v1/messages`，另外两种请求走 `/v1/tools/search` 和 `/v1/tools/fetch`。联网时目标主机固定为 `api.deepseek.com`，官方密钥留在 Python 转发端。离线时三种请求都去本机测试服务。工具每次只能搜索一个关键词，读取仅限本轮搜索接口返回的 HTTPS 候选链接。网页正文作为不可信输入处理。

<a id="trace"></a>

## 比较两次运行

```mermaid
sequenceDiagram
    participant P as Python
    participant H as Harness
    participant M as 受控模型端点
    participant W as 受控网页服务
    P->>H: session.run
    H->>M: R1 任务和两个工具
    M-->>H: C1 搜 AI 应用工程师
    H->>W: web_search
    W-->>H: 第一个候选链接
    H->>M: R2 带回 C1
    M-->>H: C2 读取第一个候选
    H->>W: web_fetch
    W-->>H: 详情含招聘类型
    H->>M: R3 带回 C2
    alt 社会招聘
        M-->>H: 给出引用第一个岗位的报告
    else 校园招聘
        M-->>H: C3 改搜智能体开发工程师
        H->>W: web_search
        W-->>H: 第二个候选链接
        H->>M: R4 带回 C3
        M-->>H: C4 读取第二个候选
        H->>W: web_fetch
        W-->>H: 社招详情
        H->>M: R5 带回 C4
        M-->>H: 排除第一条并引用第二条
    end
    H-->>P: RunResult
```

| 本地实测 | 模型请求 | 工具执行 | R3 中的 C2 | 最终入选 |
|---|---:|---:|---|---|
| A | 3 | 2 | 社会招聘 | 第一个岗位 |
| B | 5 | 4 | 校园招聘 | 第二个岗位 |

两组的标题、城市和年限完全一致。校招组故意也写“3 年以上”，用来隔离招聘类型这个变量。端点只根据最新的工具结果决定后续动作，不读组别标签。实测证明 SDK 和 Harness 的工具链能把这一差异送回模型请求。这里的补搜由受控策略触发。官方模型可能并行执行、重试或直接停止，不能要求它也走 3 或 5 步。

### 从结果回到官方源码

| 观察顺序 | 同一发布版本的源码 | 该检查什么 |
|---|---|---|
| 首次请求 R1 | [工具启用与可用性](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/web/tool-web/README.md) | `requests[0].tools` 只有两个工具，`results` 为空 |
| C1 和 C2 | [搜索参数](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/web/tool-web/src/search.ts) 和 [读取结果](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/web/tool-web/src/fetch.ts) | `calls[].args` 是查什么、读哪个链接。`http` 记录转发请求路径、状态和毫秒数 |
| 详情返回 | [工具结果写入](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/tools/src/batch.ts#L243-L266) | 用 `callId` 对齐 `toolCallId`。`event_ms` 是调用和结果事件之间的时间，可能包含排队 |
| 进入 R3 | [轮内循环](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L357-L384)、[请求组装](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L709-L725)、[消息序列化](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/llm/llm-deepseek/src/serialize.ts#L118-L146) | 核对 `tool_use_id`、工具名和参数摘要、完整内容摘要及错误位。R3 包含历史 C1 不代表它又执行了一次 |
| 补搜或停止 | [步骤返回](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L566-L579)、[轮末队列](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L407-L421)和[驱动空闲](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/agent-loop/src/agent.ts#L271-L282) | 查看有没有新调用及新关键词，最后核对 `turn/end`、`finish_reason` 和报告缺口 |

<a id="files"></a>

## 代码阅读顺序

1. [页面服务](../jobs/web.py) 接收任务，[执行器](../jobs/runner.py) 负责会话和一次提问。查看 `observe` 收到的根会话事件。
2. [转发器](../jobs/gateway.py) 在每个模型请求发出前提取用于对照的摘要。`http` 中的 200 表示该次接口响应状态，不能据此认定招聘仍然开放。
3. [证据核对](../jobs/evidence.py) 将 `tool/call`、`tool/result` 和出站 `tool_result` 串在一起。`request` 指首次出现该调用结果的请求编号。内容变化、串号或错误必须单独处理。
4. [本机受控端](../jobs/offline.py) 只在离线组加载。要改变一个变量，可改第一条详情后再运行对照。[自动化测试](../tests/test_jobs.py) 还会拦截联网模式的 HTTPS 连接，用本地服务检查三条路由与请求头。

<a id="verify"></a>

## 验收边界与排查

- **实验通过**要求根会话回调和返回事件顺序一致，正常结束，搜索来源与成功读取的详情能关联，工具内容确实回填，报告满足结构和引文检查。记录的是转发前的内容，无法直接观察官方模型内部决策。
- **报告复查**先看 `included`、`excluded`、`pending` 和 `shortfall`。入选与排除须有本次详情里的短引文。`verified` 不代表岗位真实在招，也不保证年限和技能分类完全正确。无法确认的岗位应保留在待核验区。以下是人工复核口径。
- **费用与停止**每次最多转发 16 个主模型请求、3 次搜索和 10 次读取，重试占用次数。开始后满 240 秒拒绝新请求，不强制中断在途响应。请求上限不等于金额上限。401/403 先看是哪个接口以及是否被本地拦截。若没有成功读取详情，本次标为未覆盖，不能推断市场没有岗位。
- **本地记录**含查询参数、链接、工具摘要、调用编号和通过检查的报告。输出不包含原始模型请求、整页正文或密钥。失败时查看 `failure`、`reason`、`http` 及已采集部分。不要把个人资料填入任务。任务输入也会出现在本地记录中。工作台可离线读取记录。
- **版本与复现**使用 Python 3.12、SDK 和配套运行时 `0.3.0rc2`。源码按上游发布提交 [694d7922](https://github.com/deepseek-ai/deepseek-harness/tree/694d792285df923a7c11ae86cd107c66d8e082e8) 对照，尚未证明安装包的精确构建来源。运行 `.venv/bin/python -m unittest discover -v` 检查回归，无需密钥。

### 先把“合格”说清楚

- 页面与离线对照默认目标均为 1 条，联网可调至 5 条。
- 角色按职责判断。开发 Agent、检索问答、模型工具集成或业务工作流属于候选。仅提到“会用 AI 办公”不算。保留原职位名称，可用不同关键词发现同类职位。
- 城市必须明确包含深圳，招聘类型明确为社招。模型需在 experience 中摘录年限原文。程序再对照读取的详情，按最低要求判断。“1–3 年”“3–5 年”“3 年以上”和“经验不限”可入选，“5 年以上”“5–10 年”排除。年限缺失、多个门槛无法区分、原文对不上等情况转入待核验并重算缺口。该检查只覆盖常见写法，仍应人工确认专业经验和总工作经验是否混淆。
- 搜索摘要只用于发现线索。计入报告必须有可读的企业职位详情、稳定链接、核验时间和要求依据。明确下架的排除，状态无法确认的单列，保留页面所见开放信号。页面能打开本身不足以认定在招。
- 技术要求分为必备、加分、职责涉及、性质未明确。未写薪资就留空。统计按去重后的岗位计数，同一岗位提及同一技术多次只算一次。报告写“本次核验的 5 个岗位中有 3 个明确要求”，不能外推为全市场比例。
