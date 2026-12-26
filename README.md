# Learn DeepSeek Harness · DeepSeek Harness 源码与 Python 实践

目标是用 DeepSeek Harness SDK 构建能调用企业服务的 Agent。[源码研读](docs/product-design.md#全站框架)从一次调用追到最终答复，帮助业务读者看懂证据，帮助应用开发者确定接入边界，也让框架维护者能核实执行条件。[Agent 实战](docs/job-research-agent.md#goal)保留在独立工作台。

[课程结构与禁止项](docs/product-design.md#禁止项与验收) · [逐章审计与反例](docs/course-audit.md) · [文档 Agent 学习路径与专题索引](course/README.md)

**课程研究**　[R01 · 仓库组织与发布验证](docs/learn-claude-code-repository.md) · [R02 · 逐课对照与第一课试教](docs/learn-claude-code-curriculum.md) · [R03 · 网站交互与动态线图](docs/learn-claude-code-interaction.md) · [Claude Code 与 DSH 机制比较](docs/product-design.md#comparison)

## 工具与执行 · 第一章

在仓库根目录执行 `npm run dev`，打开 [查得到启动命令，为什么跑不了自检？](http://127.0.0.1:5173/first-run)。在同一个 sdk-minimal 环境中改变 read 和 bash，改名或移走配置，追踪模型看见的工具、下一次请求和业务结果。页面使用已采集的结果，无需密钥。

- [教学设计](course/first-run/design.md) · [讲义](course/first-run/lesson.html) · [实验记录](course/first-run/runs.json)
- 独立导出可执行 `node frontend/learn/first-run.mjs Agent-Loop.html`。原版课程与导出命令保留。
- [最小 Agent](examples/first_agent.py) 与下方实验使用相同环境。执行 `python -m examples.first_agent`，先看工具清单和请求次数，再对照两次自检的不同结果。
- [复现实验](examples/capability_lab.py) 需要 Linux、Python 3.12、requirements.txt 固定的 SDK、Node.js 与 npm。在独立的开发环境运行 `python -m examples.capability_lab`。脚本创建临时项目、启动本地模型替身和 SDK，并执行受控命令。随机自检标记每次不同，其他环境可能出现不同输出。不要用未知项目替换实验材料。
- 固定源码选段的版本见 [excerpts.json](course/first-run/excerpts.json)。在对应版本的上游源码根目录设置环境变量 `DSH_SOURCE` 指向该目录，再在本项目运行 `npm test` 可以核对行号。

## 历史课程 · 用同一个 Agent 学会做取舍

“甲沿用主文档版本，试制件除外。”遇到这样的记录，第一次查询只告诉你接下来该查什么。先看循环如何接手，再接入查询工具。换成受限的乙，就能看出哪里缺了权限检查。把拒绝记在读取函数里，又会漏掉根本没进函数的调用。这时再读执行钩子。

[Python 示例](examples/version_agent.py)用真实 SDK 和本地脚本模型验证最后一个问题。即使运行正常结束，答复也可能与工具返回的版本不符。按下文安装 SDK 后，在根目录运行 `python -m examples.version_agent`。示例只使用临时文件，权限由应用在调用 SDK 前检查。页面演示的运行时钩子另见源码推演。

## 打开学习路径

在仓库根目录启动课程站。需要 Node.js 20 或以上版本和 npm，无需安装依赖、配置密钥或启动 Python。

```sh
npm run dev
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。修改讲义后刷新页面即可。按 Ctrl+C 停止服务。端口冲突时可在 Mac 终端运行 `PORT=0 npm run dev`，打开终端打印的地址。

[前端服务](frontend/learn/serve.mjs)只提供课程页面和课程数据。运行 `npm test` 校验站点资源和章节交互。也可以直接读[逐课讲义](course/README.md)，或在浏览器打开已导出的 `Learn-DeepSeek-Harness.html` 离线阅读。

初次阅读点「学习路径」，从左侧目录进入「智能体循环」，试着把查询结果交给模型。窄屏点左上角目录。想看完整过程，点「SDK 主线」。从 Python 提交“甲文档的已发布版本是什么？”开始，逐步对照会话、模型和工具之间的消息。选「乙先完成」观察暂存，再选「读取被拒」检查最后返回的业务状态。点击箭头可查看固定版本 Python 与 TypeScript 源码。这是教学推演，无需密钥。文档查询工具为虚构示例。

想比较固定流程与自主循环，可以从[第一课](course/s01/README.md)开始。先看「学习」里的三种选择，再进「模拟」选「间接引用」，给固定流程加上「也查主文档」的规则。两种方案都能得到 第 3 版，为什么模型请求次数不同？在下方切换「工具要求结束」，点击第 579 行进入「源码分析」。最后到「深入探索」解释为什么循环引用无法靠增加步数解决。

不熟悉 TypeScript 可以在 s10「消息派生」的模拟里点「空助手消息」。用中文动作观察空内容被跳过、读取位置仍增加，切换「源码名称」对照同一条线，点击行号看原文和中文读法。参见[全站框架与源码入口](docs/product-design.md#全站框架)。

想把全套讲义带到另一台电脑，可以在仓库根目录运行 `node frontend/learn/export.mjs Learn-DeepSeek-Harness.html`。生成的单文件包含图、讲义与源码选段，浏览器禁用脚本时仍能按目录翻阅。交互推演需要启用脚本。

## 打开工作台

实践工作台与理论站分开。安装项目依赖后，在项目根目录运行 `python -m jobs.web`。它使用独立的本地端口，自动打开岗位搜索 `/#practice/jobs`，不再提供课程站 `/learn/`。保留终端窗口，后续查询在工作台里完成。Mac 也可双击 [Start-Jobs.command](Start-Jobs.command) 准备依赖并启动同一个服务。需要 Python 3.10 或更高版本，推荐 3.12。

**原实验台的源码研读**　切换到「源码研读」，先看「请求组装」。为什么 5 条日志只得到 3 条消息？点右侧「启动搜索」，再切换「替换成摘要」。点击中间第 710 行的 `deriveMessages()` 进入[实际实现](https://github.com/deepseek-ai/deepseek-harness/blob/694d792285df923a7c11ae86cd107c66d8e082e8/packages/core/session-store/src/index.ts#L573-L598)，看它取哪些记录、什么时候复用缓存。做完自测可以跳到对应的判断依据。切换「模型调用与响应」「工具执行」「循环控制」继续学习，所有节点都可以独立跟读。这里用教学输入推演，不发起模型请求。

**Agent 实战**　在「响应分支」重置后点「用岗位案例验证」，进入第 3 步的实测对照。点 ⇄ 交换路径。实战里的「源码研读」可跳回对应机制。模拟模型和岗位，重跑对照无需密钥。其他推演条件缺少对应记录时，按钮显示「查看标准案例」。

**采集自己的函数执行记录。** 内置样本已经含有内部记录。若要对新查询也进行内部采集，在 Node 24.22.3 或更高的 24.x 环境中运行一次 `npm --prefix runtime install`，再刷新页面。未安装时保留标准 SDK 路径。详见[采集方式与实验数据](docs/job-research-agent.md#mechanism)。

1. 切到「Agent 实战 → 岗位搜索」，在「想研究哪些岗位？」中填写任务。默认范围为深圳、AI 应用相关社招、最低经验要求低于 5 年。
2. 点「联网搜索」确认条件和费用。密钥从启动环境或根目录的 `.env` 读取。也可以免费运行「首条是社招」和「首条是校招」两组模拟任务。
3. 在「执行过程」选择一个页面，点「查看这次请求」核对发给模型的内容。从「岗位结果」可回到对应的读取步骤。已有记录可直接点「打开运行记录」回放，无需再次搜索。详见[岗位实验操作说明](docs/job-research-agent.md#replay)。

## 代码入口

| 位置 | 职责 |
|---|---|
| [course/](course/) | 每课的讲义、源码选段与模拟分支，第一课另有独立的策略比较程序 |
| [frontend/](frontend/) | [理论阅读站](frontend/learn/)、 [源码研读](frontend/source/)、[任务界面](frontend/index.html)、[提交和结果](frontend/app.js)、[岗位依据](frontend/workbench.js)、[访问信息提取](frontend/trace.js)、[源码与回放联动](frontend/mechanism.js)。[examples/](frontend/examples/) 保留五组合成教学示例 |
| [runtime/](runtime/) | 同版官方运行时的[内部观察点](runtime/probe.mjs)、源码摘要和[两组实测记录](runtime/sample.json) |
| [jobs/](jobs/) | [HTTP 接口](jobs/web.py)和[命令行](jobs/__main__.py)共用 [SDK 执行器](jobs/runner.py)。[转发器](jobs/gateway.py)记录请求，[证据核对](jobs/evidence.py)关联返回与回填 |
| [review/](review/) | 测试报告复盘、配置切换与会话恢复实验 |
| [tests/](tests/) | 执行 `python -m unittest discover -v` 与 `node --test tests/*.test.mjs` |
| [docs/](docs/) | [产品与九个专题](docs/product-design.md)、[架构画布](docs/compare-workbench.svg)、[技术设计](docs/technical-design.md)、[SDK 集成分析](docs/runtime-integration.md) |
| `runs/jobs/` | 本地实验数据，已被 Git 忽略。工作台可直接打开其中的 `trace.json` |

## 其他运行方式

**基础实验**　按[本地安装说明](#mac-setup)运行 `python agent_loop.py --compare`，对比 C、D 两组。

**岗位对照**　运行 `python -m jobs`，两次运行只改第一个岗位的招聘类型。[运行时序](docs/job-research-agent.md#trace)展示第 3 次模型请求后的不同路径。

**可选命令行查询**　在环境变量或项目根目录 `.env` 中配置 `DEEPSEEK_API_KEY` 后使用 `python -m jobs --live --city 深圳 --target 1`。调用官方模型和 Search、Fetch API，可能产生费用。尚未用官方密钥联测。查阅[运行方法与数据范围](docs/job-research-agent.md#verify)，不需要 MCP 和 OpenCLI。

[文件读取对照](docs/runtime-integration.md#first-pair)保留为 T4 基础实验。下表只列已有代码，完整问题与实践条件见[专题对照](docs/product-design.md#topics)。

| 研究专题 | 先看什么 | 在哪里核对 |
|---|---|---|
| T4 Agent Loop | 为什么一次输入可以触发多次模型请求？ | [01A](agent_loop.py) 的 `run_case` 和 `check_case`，再看 [01B](real_loop.py) 的 `verify` |
| T2 启动、T5 工具 | 换 Profile 后，工具还在清单里吗？调用成功了吗？ | [profiles](review/__main__.py) 对照请求定义与执行结果 |
| T3 会话、T6 上下文 | 文件已换，旧信息从哪里来？ | [sessions](review/__main__.py) 与 [Evidence](review/evidence.py) |
| T1 任务选择、T7 插件、T8 协作、T9 执行治理 | 按题选用材料判读、源码推演或有条件的实验 | 见[实践边界](docs/product-design.md#topics)，不强制每题执行 SDK |

## 从哪个问题开始？

| 问题 | 运行命令 | 重点观察 |
|---|---|---|
| 01 为什么一次 run 可以有多个 Step？ | `python agent_loop.py --compare` | 同样结束，任务结果可能不同 |
| 02 换一套启动配置，助手还读得到测试报告吗？ | `python -m review profiles` | 工具清单和调用结果 |
| 03 报告被替换后，助手怎样对比上次结果？ | `python -m review sessions` | 原会话、新会话、重启恢复三种请求 |
| 04 真实模型能否正确复盘？ | `python -m review sessions --live` | 先配置密钥，按用量计费。模型的五组判断与本地计算分别核对 |
| 05 哪条岗位详情触发补搜？ | `python -m jobs` | [对比两份 trace.json](docs/job-research-agent.md#trace) |

先按下文安装依赖，在仓库根目录运行。上表 `python` 指当前虚拟环境的解释器，未激活时用 `.venv/bin/python`。02–04 共用[测试复盘助手](review/README.md)，可直接比较两份 JUnit XML。无需给每个概念创建独立脚本。

## 第一章 · 谁决定 Agent 继续还是结束？

同一个问题，Python 只调用一次 `harness.run()`。如果模型直接回答、要求读文件、传入错误参数，Harness 各自会做什么？

1. **01A 对照实验**。先预测每组会请求几次模型，再运行 `python agent_loop.py --compare`。用固定的模型响应研究运行时的控制流程，无需密钥。
2. **01B 真实任务**。运行 `python real_loop.py --live`，让官方模型自己选择工具生成项目说明。用 01A 的判断方法解释这次执行。需要密钥，按用量计费。

## 公开材料范围

仓库示例和公开证据只使用合成数据。凭据、原始会话、个人配置和真实业务材料留在本地。发布实验结论时注明版本、复现步骤和证据缺口。

## 第一章 · 01A 同一个问题的四条执行路径

在 test 分支的仓库根目录执行。验证环境为 Python 3.12，SDK 和配套运行时均为 0.3.0rc2。只需本机回环端口，无需配置模型密钥。

<a id="mac-setup"></a>

### Mac 本地运行

首次下载请直接选择 `test` 分支。

```bash
git clone -b test https://github.com/aihao16888/learn-deepseek-harness.git
cd learn-deepseek-harness
```

如果已经克隆过原仓库，无需重新下载或改本地目录名。在原目录运行 `git remote -v`。仅当 `origin` 仍指向旧地址 `aihao16888/nexus` 或 `aihao16888/dsh-practise` 时，用 `git remote set-url origin https://github.com/aihao16888/learn-deepseek-harness.git` 更新 HTTPS 地址。使用 SSH 时对应地址为 `git@github.com:aihao16888/learn-deepseek-harness.git`。确认本地改动已保存后，执行 `git switch test` 和 `git pull --ff-only origin test`。

确认 `python3 --version`，推荐使用 Python 3.12。首次运行时创建虚拟环境并安装 [requirements.txt](requirements.txt) 声明的 SDK。pip 会自动安装配套运行时。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python agent_loop.py --compare
```

若已激活安装了依赖的 Conda 环境，执行 `python agent_loop.py --compare` 即可。不加 `--compare` 时只跑 B 组，输出六项检查。

### 先预测，再看运行结果

同一份 `versions.json` 中保存一个随机值。四组都使用同一句提问、同一份文件，每组启动独立会话。只有模拟模型的回答策略不同。SDK、Runtime、工具参数校验和文件读取都真实执行。

先想两个问题。模型看见 `read` 就会执行它吗？如果工具参数错了，谁决定再试一次？

| 组别 | 模拟模型的行为 | 实测请求数 / Step 数 | 工具调用数 | 结束原因 | 答案命中随机值 |
|---|---|---|---|---|---|
| A | 直接回答 missing | 1 / 1 | 0 | completed | 否 |
| B | 请求 read，参数为 file_path，随后回答 | 2 / 2 | 1 | completed | 是 |
| C | 把参数写成 path，收到错误后回答 missing | 2 / 2 | 1 | completed | 否 |
| D | 先传 path，收到错误后改为 file_path 再请求 read | 3 / 3 | 2 | completed | 是 |

**A 与 B 看工具选择。** 两组第一次请求都提供 read。A 的模型回复里没有工具调用，Harness 没有读文件。B 的模型发出调用，Harness 执行并将结果带入下一次请求。

**C 与 D 看谁决定重试。** 两组的第一个调用都在参数校验时失败，都将错误送入第二次请求。只有 D 的第二次模型响应发出新的工具调用。第一条 ID 对应错误，第二条 ID 对应成功。这次修正由模拟模型明确提出。这里研究的是参数错误后的再次调用，网络请求重试另有机制。

```mermaid
flowchart TD
    A["C 和 D 第一次都传 path"] --> B["Harness 返回 INVALID_ARGS"]
    B --> C["第二次模型请求带上错误结果"]
    C --> D{"模型又发出工具调用吗？"}
    D -->|C 组没有| E["回答 missing，结束"]
    D -->|D 组有| F["用新调用 ID 传入 file_path"]
    F --> G["第三次请求带上读取结果"]
    G --> H["回答正确，结束"]
    style C fill:#FFF1C2,stroke:#BA6B00,color:#222
    style D fill:#FFD18B,stroke:#BA6B00,color:#222
```

**B 和 C 看任务是否成功。** 步数相同、结束原因相同，答案却不同。判断是否完成用户要求，需要核对文件真值。对照实验退出码为 0 表示四组行为符合预期，包括 A 和 C 没有答对。

### 对照代码找原因

先看 [agent_loop.py](agent_loop.py) 的 `run_case`，找到唯一一次 `harness.run`。再看 `Endpoint.do_POST`，它只响应收到的请求。最后看 `check_case` 如何把 SDK 事件与下一次 HTTP 请求中的工具结果按 ID、内容和错误状态配对。终端按步骤回放，四组都检查请求数和步骤数，实际应用中两者可能因重试而不同。

沿着官方 [step 的返回值](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L568-L579) 往上追到 [turn 的退出条件](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L357-L384)。正常路径下，没有工具调用时 step 返回 completed。工具批次没有要求结束时，step 返回 null，外层循环继续。即使 step 已完成，turn 还要检查是否有等待处理的下一步输入。[下一次请求组装](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L710-L725) 从会话取出消息。源码链接用于理解机制，实测数据来自仓库锁定的 SDK 与运行时。

## 第一章 · 01B 官方模型如何获取项目资料

沿用上面的 Python 环境。在仓库根目录执行 `python real_loop.py` 可离线复用 01A 的模拟端。离线端只返回标识，用来检查通信和证据关联，不评价 Markdown。

在 Mac 的 zsh 中执行以下命令进行真实实验。使用官方 deepseek-flash，可能发生多次计费请求。密钥只在子 shell 中输入，不写入仓库。已有环境变量时直接执行最后的 Python 命令。

```zsh
(
  read -rs 'DEEPSEEK_API_KEY?DeepSeek API Key: '
  echo
  export DEEPSEEK_API_KEY
  python real_loop.py --live
)
```

长期使用可把密钥写进仓库根目录的 `.env`，内容为 `DEEPSEEK_API_KEY=sk-...`。该文件已被 `.gitignore` 排除。程序先读环境变量，缺失时再读 `.env`，取值后会从环境中移除，不交给子进程。之后直接执行 `python real_loop.py --live` 或 `python -m jobs --live`。

### 观察一次 run 怎样产生多个步骤

脚本创建临时 Echo 项目，里面只有 echo.py 与 versions.json。任务要求生成 Markdown 项目说明，未指定工具或文件名。运行时可以自行选择工具。工作目录和 Harness home 是临时目录，不能替代系统沙箱。请在无敏感资料的隔离环境运行。官方服务会收到模型请求及工具返回的上下文。

1. 先读 run 和 PROMPT。随机构建标识只写入项目资料。第一次请求应看不到它。
2. Relay 只监听本机，实时打印请求摘要。真实模式经 HTTPS 转发到官方 Anthropic 兼容接口。每次请求的历史工具结果可能重复出现，不能据此累计执行次数。
3. verify 在运行结束后按 SDK 事件顺序回放步骤。用 tool/call 的 callId 关联 tool/result 的 toolCallId，再匹配后续请求中的 tool_use_id。观察哪个工具带回了标识。
4. PASS 要求首次请求不含标识、匹配的成功工具结果带着标识进入后续请求、回答含标识且正常结束。人工核对 Markdown 是否准确描述 Echo 和 echo.py。completed 只说明本轮结束。若模型未调用工具或证据不全，脚本返回非零。

对照练习：在本地临时将 summarize 中的 results 返回值替换为 {}。即使工具成功、答案正确，关联验证也应失败。这模拟丢失观测证据，并未改变模型输入。

源码对照：[SDK 入口](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/python/sdk/src/deepseek_harness/api.py) 的 run 发起任务。[Runtime](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts) 搜索 step/start、this.step 和 toolCalls.length，跟踪一次步骤如何执行以及没有工具调用时的完成分支。链接固定在上游 9e7a0955，具体行为以本仓库锁定的 0.3.0rc2 运行记录为准。

### 请求与事件怎样对应

```mermaid
sequenceDiagram
    participant N as Learn DeepSeek Harness · real_loop.py
    participant H as Harness Runtime
    participant R as 本地观察服务
    participant M as DeepSeek 官方模型
    N->>H: 调用一次 run
    loop 每次模型请求
        H->>R: 消息与可选工具
        R->>M: 记录摘要并原样转发请求体
        M-->>R: 流式响应
        R-->>H: 原样转发响应体
        alt 模型要求执行工具
            H->>H: 执行工具并记录结果，判断是否继续
        else 模型给出最终回答
            H->>H: 检查待处理消息与结束条件
        end
    end
    H-->>N: 执行事件与最终回答
```

01B 实时显示请求摘要和首次可选工具，结束后回放事件。工具列表表示可用范围，实际选择看 tool/call。重试可能产生额外请求，不能直接用请求数计算 Step 数。在线模式使用[官方 Anthropic 兼容接口](https://api-docs.deepseek.com/guides/anthropic_api/)。离线模式的 HTTP 200 仅来自本机。

| 观察终端 | 验证逻辑 | 对照官方源码 |
|---|---|---|
| 首次请求标识可见为 False，可选工具列表中有没有 read | 工具可用和模型选中是两件事 | [preStep 捕获工具并组装提示](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L286-L313) |
| 事件回放中的调用、结果和编号 | Harness 从模型响应提取工具调用，执行后决定是否继续 | [step 与 tools.execute](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L568-L579) |
| 后续请求携带相同 ID 和随机值 | 工具结果已经进入发出的消息，另一次请求由运行时发起 | [turn 循环](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L332-L385) 和 [buildRequest 中的 deriveMessages](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L650) |
| 结束原因和答案中的标识 | 分别判断任务是否结束、答案是否正确 | [turn/end](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/packages/core/agent-loop/src/agent.ts#L400-L420) |

上表链接是源码阅读基线，未确认与 SDK 0.3.0rc2 打包提交完全一致。

### 自动验证

运行 `python -m unittest -v tests.test_real_loop`，无需密钥。测试复用 SDK 与本地服务，检查真实读文件的过程。另用合成事件验证丢失回填、编号不符、工具错误、首次请求泄露标识和缺失结束事件都能被识别。
