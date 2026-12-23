# R01 · Learn Claude Code 如何组织、验证和交付一节课

[项目首页](../README.md) · [产品设计](product-design.md) · [复核实验](#experiments) · [采用决策](#decisions)

**结论**　让一个刚进仓库的人先读懂一个问题，再运行一个能改变答案的例子。对维护者，最重要的是只改一处教学事实，能立刻知道哪些讲义、动画、测试和网页需要一起更新。Learn Claude Code 做到了讲义和源码的自动提取，手写场景与动画仍有可能落后。我们的第一课应该优先解决这个问题。

2026-12-23 研究记录。参考仓库固定到 [main · 448c75bb](https://github.com/shareAI-lab/learn-claude-code/tree/448c75bb596917ad196cc1fb7558f459c5c50fdd)，本项目基线为 [test · 2819a05b](https://github.com/aihao16888/learn-deepseek-harness/tree/2819a05bd5b6a73e76e168bacf5ad8a2ab2af034)。[在线站点](https://learn.shareai.run/zh/s01/)独立取样，未取得部署提交号。本文研究的是社区教学项目，不据此推断 Claude Code 产品内部实现。

## 1. 先沿第一课走一遍

假设你改了第一课的停止条件。读者会在 GitHub 中文讲义、网页源码、模拟、动态图和设计解释里看到同一个判断吗？

```mermaid
flowchart TD
    A["章节目录 s01_agent_loop"] --> B["三语讲义与插图"]
    A --> C["code.py"]
    B --> D["构建时提取"]
    C --> D
    D --> E["讲义索引与插图"]
    D --> F["源码索引与章节差异"]
    E --> G["课程页面"]
    F --> G
    H["手写场景与设计注解"] --> G
    I["专用动画与流程图"] --> G
    J["课程顺序和元数据"] --> D
    J --> G
    style D fill:#ffedce,stroke:#d68b20
    style H fill:#fff5df,stroke:#d68b20
    style I fill:#fff5df,stroke:#d68b20
```

| 学员看到什么 | 作者改哪里 | 自动更新到哪里 |
|---|---|---|
| 第一课的动机、前后章节、示意图 | [中文讲义](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s01_agent_loop/README.zh.md)、同目录英文和日文讲义、`images/` | [提取器](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/scripts/extract-content.ts#L232-L290)复制图片，改写图片与章节链接，剥离仓库语言导航。网页从 `docs.json` 按章节和语言读取 |
| 能运行的最小循环 | [code.py](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s01_agent_loop/code.py#L96-L127) | [代码提取](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/scripts/extract-content.ts#L292-L322)保留源码，提取函数、类和工具等。网页源码来自 `versions.json` |
| 这一课新增了什么 | [章节顺序和设计要点](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/lib/constants.ts)加上前后两份代码 | [相邻比较](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/scripts/extract-content.ts#L424-L450)计算新工具、函数、类和行数差。第一课到第二课实测增加 4 个工具、5 个函数、43 行计数。行数无法说明为什么值得加这些工具 |
| 模拟一次任务 | [场景文件](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/data/scenarios/s01.json)描述写入并检查 hello.py 的过程 | [模拟器](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/components/simulator/agent-loop-simulator.tsx)读取步骤，[播放逻辑](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/hooks/useSimulator.ts)控制进度。播放不执行章节 Python |
| 为什么只给一个工具 | [设计决策](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/data/annotations/s01.json)、语言资源和 [展示组件](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/components/architecture/design-decisions.tsx) | 设计注解由人编写，与源码页分开维护 |
| 动画、执行分支、深入探索 | [动画注册表](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/components/visualizations/index.tsx)、[流程数据](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/data/execution-flows.ts) | [章节客户端](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/app/%5Blocale%5D/%28learn%29/%5Bversion%5D/client.tsx)组合视图。动画表覆盖 s01–s15；s16、s17 仍有场景和源码，未注册专用首屏动画 |

**两个容易漏掉的环节。** [扫描器](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/scripts/extract-content.ts#L42-L58)只识别符合命名约定且含 `code.py` 的根目录。[路由生成](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/app/%5Blocale%5D/%28learn%29/%5Bversion%5D/page.tsx)还要读学习顺序和元数据。单放一个新文件夹，不能保证产生可导航的课程页。另一个例子是 s05 实际加载名为 `s03-todo-write` 的组件，判断归属要查注册表。

## 2. 目录为什么这样分

| 范围 | 职责与证据 | 维护成本 |
|---|---|---|
| [三语首页](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/README-zh.md)与 `sNN_topic/` | 首页提供入口和新旧路线对照。每课可在 GitHub 单独阅读，代码、讲义、图一起审阅 | 同题材跨章节重复，改动常需多处核对 |
| `agents/`、`docs/{en,zh,ja}/` | 旧 12 课过渡材料。[入口判断](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/scripts/extract-content.ts#L462-L490)在发现根目录课程时整套选用新路径，不会按单节回退到旧文档 | 旧链接可继续使用，但目录编号会重叠。旧版 s03 是待办，新版 s03 是权限 |
| `skills/` 与运行依赖 | [s07](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s07_skill_loading/code.py#L46-L96)从工作目录查找技能。[s16](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s16_workflow_runtime/code.py#L813-L835)加载 s15，[s15](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s15_integrated_harness/code.py#L84-L102)再加载 s09 | 能单独阅读和能脱离仓库运行是两回事。后期课程需写清依赖、工作目录、密钥与副作用 |
| `web/` | 章节原文、生成数据、交互资源、展示组件各有来源。[启动和构建命令](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/package.json)均先提取内容 | 构建会刷新索引，但手写的图示与模拟需要另行验证 |
| `tests/` 和 `.github/workflows/` | 测试章节结构、运行边界和部分场景与真实实现的吻合度，见下方实测 | 测试覆盖随章节变化，不能从一个通过状态推断所有页面正确 |
| [贡献约定](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/CONTRIBUTING.md)与 [MIT 许可](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/LICENSE) | 聚焦单个教学问题、控制示例复杂度、同步三语并修改现行目录 | 多语维护要付出审核成本。本研究只借鉴组织方式，未将参考项目代码或图片移入本仓库 |

## 3. 为什么网页是 20 课，仓库是 17 课

用五个历史提交的完整树统计根目录章节，逐一比较主题。日期取提交记录的作者日期。表内展示关键变化，提交数之间不代表逐次发布。

| 日期 | 提交 | 章节数 | 变化 |
|---|---|---:|---|
| 2026-05-25 | [`fdd7d2a8`](https://github.com/shareAI-lab/learn-claude-code/commit/fdd7d2a851ec33f46d92aafd2e8fda6c9a9f1ab4) | 20 | s10 为系统提示词，s20 为综合回合。与在线目录主题相符 |
| 2026-07-30 | [`cb8fae1b`](https://github.com/shareAI-lab/learn-claude-code/commit/cb8fae1bddffe4458ccb89b64abcda3aced870c2) | 22 | 末尾出现工作流和目标循环 |
| 2026-07-30 | [`2d690193`](https://github.com/shareAI-lab/learn-claude-code/commit/2d69019342e8036c54fec56573c496964d847e75) | 21 | 团队协议不再单列，后续编号前移 |
| 2026-08-03 | [`b36dbcd8`](https://github.com/shareAI-lab/learn-claude-code/commit/b36dbcd84f3884e07d98e92e73e8dcc1ba9d3bd5) | 19 | 自主队友和工作目录隔离不再单列 |
| 2026-08-11 | [`7e2f2fd9`](https://github.com/shareAI-lab/learn-claude-code/commit/7e2f2fd99bc3e4090a66a12e5cf19cdd2afa5c35) | 17 | 系统提示词、异常恢复不再单列。s10 改为任务系统，末节为目标循环 |

[线上 s10](https://learn.shareai.run/zh/s10/)和[当前 s10](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s10_task_system/README.zh.md)的差别表明，课号只在一套目录内有意义。[线上 s20](https://learn.shareai.run/zh/s20/)也不能直接对应当前 s17。当前[团队课](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s13_agent_teams/README.zh.md#L31-L53)把任务领取、协议、工作目录隔离放在一起，原有知识点可能合并或改变范围。要看内容才能判断。

能确认课程多次重组，线上与当前仓库所见内容不一致。不能仅凭目录判断站点部署了哪次提交、是否存在缓存或维护者为何保留旧版。R02 应按学习问题追踪同题内容，保留两套编号。

<a id="experiments"></a>

## 4. 复核实验 · 自动生成能保证什么

在隔离目录按 Git blob 校验了 198 份输入，包括 17 份 Python、51 份讲义、74 个 SVG、17 个场景、17 份注解及 22 份脚本和配置等。未向模型发请求，也没有运行教学程序提供的 Shell 工具。

### 实验 A · 从零生成并一次只改一个条件

| 操作 | 实际观察 | 说明 |
|---|---|---|
| 执行提取器 | 得到 17 个版本条目、16 组相邻差异、51 条讲义；两个 JSON 和 74 个图文件与提交中对应的 Git blob 全部相同 | 这批生成物可复现 |
| 只在 s01 中文讲义尾部加一句话 | 仅 `docs.json` 改变 | 讲义编辑不会更新源码和模拟 |
| 恢复后只给 s01 的 Python 加一个空函数 | 仅 `versions.json` 改变 | 可以生成代码差异，但动画和场景没有跟着变化 |
| 临时移走 s01 中文讲义 | 提取仍成功，讲义减到 50 条；章节完整性测试失败 | [网页会尝试英文回退](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/components/docs/doc-renderer.tsx#L64-L82)。能打开网页不能证明中文内容完整 |

每次变更后都恢复原始输入再提取，并比较所有已取样的 Web 文件。逐一校验了场景、注解 JSON 的 `version` 与文件名，34 份均一致。这只能验证编号，不能验证讲述的原理。

### 实验 B · 代码与动态图对同一个输入给出了不同提示

假设模型回复只有“我会继续搜索”，没有发出任何可执行指令。此时再附上一个表示“我要用工具”的结束标志，会真的调用搜索吗？反过来，结束标志说“结束”，正文却含有工具指令，又会怎样？

对[当前第一课原函数](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/s01_agent_loop/code.py#L96-L127)单独做离线测试。用 Python 的 AST 提取 `agent_loop`，替换模型与工具为内存桩。第二次模型回复固定为普通文字。观测的是教学循环调用桩的次数。

| 第一次回复的结束标志 | 第一次回复的内容 | 请求模型次数 | 工具次数 |
|---|---|---:|---:|
| `tool_use` | 空列表 | 1 | 0 |
| `tool_use` | 一个空文本块 | 1 | 0 |
| `end_turn` | 一个有效工具调用块 | 2 | 1，结果与调用编号匹配 |

**原因**　[早期版本](https://github.com/shareAI-lab/learn-claude-code/blob/fdd7d2a851ec33f46d92aafd2e8fda6c9a9f1ab4/s01_agent_loop/code.py)和[线上第一课教学示例](https://learn.shareai.run/zh/s01/)检查结束标志。[8 月修订后的实现](https://github.com/shareAI-lab/learn-claude-code/blob/168fff86dd3dd2168eeb1c543832e1287980bf64/s01_agent_loop/code.py)及当前代码检查实际内容块。当前[动画](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/components/visualizations/s01-agent-loop.tsx#L164-L179)仍用结束标志标出循环条件，[模拟末步注释](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/src/data/scenarios/s01.json#L43-L50)也保留旧说法。普通成功路径上两种信号往往一致，只有让它们冲突才看得出区别。

参考项目本身已有[同类边界测试](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/tests/test_agent_loop_boundaries.py#L219-L275)。这说明代码测试能捕获错误执行，但还需检查解释是否与执行一致。这里没有用异常输入测试真实 Claude Code，也没有推断 DSH 必然接受不一致的供应商响应。

### 读者如何复核

在参考仓库干净的临时副本中执行以下命令。提取器会重建 `web/public/course-assets/`。下面用项目标准工具链，依赖安装需要联网。

```bash
git clone https://github.com/shareAI-lab/learn-claude-code.git
cd learn-claude-code
git switch --detach 448c75bb596917ad196cc1fb7558f459c5c50fdd
npm --prefix web ci
npm --prefix web run extract
git diff --exit-code -- web/src/data/generated web/public/course-assets
git status --short -- web/src/data/generated web/public/course-assets
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt pytest
python -m pytest -q tests/test_chapter_readmes.py
python -m pytest -q tests/test_agent_loop_boundaries.py -k "s01_agent_loop and test_parent_loop"
```

本次复核用 Node 24.24.0 的原生 TypeScript 支持，在临时副本补了模块扩展名与 `__dirname`，未改提取逻辑。用 Python 3.12.16 直接调用[三个章节检查函数](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/tests/test_chapter_readmes.py)，分别覆盖文件、导航、编译，全部通过。边界实验为独立复现。未在本地运行全量 pytest、Next.js 构建或真实浏览器交互。

## 5. 从贡献到上线，谁负责拦住错误？

1. **提交前。** 贡献指南要求单次修改聚焦一个问题，三语内容同时维护，同一示例的代码块对齐。现有章节结构检查覆盖数量、文件名、导航和 Python 编译，单靠这些检查无法判断三种语言是否表达同一条件。
2. **合并前与推送后。** 两份工作流都监听目标为 main 的 PR 和 main 推送。[CI](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/.github/workflows/ci.yml)在 Node 20 下安装依赖、类型检查、构建。[Test](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/.github/workflows/test.yml)运行 Python 3.11 的 pytest 和另一份 Web 构建。两者有重复，没必要原样照用。
3. **场景校验。** 最有价值的是[s16 的做法](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/tests/test_web_scenarios.py#L214-L281)。把场景中展示的结果与确定性运行结果比较，另查继承的工具及特定章节的生成源码。它比只检查 JSON 能否解析更接近教学要求。
4. **交付边界。** 此提交的 [CI](https://github.com/shareAI-lab/learn-claude-code/actions/runs/43720338329) 和 [Test](https://github.com/shareAI-lab/learn-claude-code/actions/runs/43720338294) 均显示成功。[Next.js 配置](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/next.config.ts)输出静态站，[Vercel 配置](https://github.com/shareAI-lab/learn-claude-code/blob/448c75bb596917ad196cc1fb7558f459c5c50fdd/web/vercel.json)包含域名和首页重定向。两份工作流中未见部署步骤。构建成功、公开网址可访问、该网址确实运行这个提交，是三件要分别核实的事。

<a id="decisions"></a>

## 6. 对 Learn DeepSeek Harness 的采用决策

以下是设计建议。本次只更新研究文档和入口，保留当前运行方式。

| 决策 | 依据与取舍 | 可以动手验收的条件 |
|---|---|---|
| **采用** 每课一份可独立阅读的讲义 | 已有 [README](../README.md) 同时承担启动、教程和实验手册。首页应帮助读者选课，第一份独立课程成熟后再迁出相应内容 | 从 GitHub 首页两次点击内找到问题、示例、预期输出和所需依赖 |
| **调整** 用稳定英文主题名标识课程，顺序单独维护 | `s10` 已对应两个不同主题。建议初课使用 `lessons/agent-loop/`，由课程表决定显示次序。先验证一节，不建空目录 | 插入前置课后，旧 URL、测试和已收藏的源码定位仍指向原问题 |
| **采用** 讲义和示例各维护一份 | 保留现有 `frontend/`，从课程来源读取。设计笔记留在 `docs/`，已有 `jobs/` 留作 SDK 实验。为换名字搬到 `web/` 不会减少重复维护 | 改讲义后网站和 GitHub 一致。改代码后不再编辑第二份代码字符串 |
| **加强** 把推演与实测明确分开 | 复用[路径判断](../frontend/source/model.js)、[测试](../tests/source.test.mjs)、[固定源码](../runtime/sources.json)与[已有回放](../runtime/sample.json)。页面用同一用例的输入和期望生成分支提示，不另写独立判断 | 改错工具条件时，执行测试和页面解释测试至少有一项变红。没有匹配记录时不出现实测标签 |
| **调整** 分开维护课程版本、DSH 源码版本和运行记录 | 构建元信息保存课程提交、上游提交和样本版本。页面部署后对照公开版本标记 | 更换 DSH 版本后，旧行号失效能被检测。旧样本继续显示原版本 |
| **暂缓** 多语齐发、每课专属动画和双重构建 | 先打磨中文，复用消息对照、条件切换、源码定位。翻译只在有人能维护时开放。构建采用一次生成、多项检查 | 缺已承诺的语言必须报错。没有专用动画时仍能手动改变输入、核对结果 |
| **保留** 一条源码学习路线和一条 SDK 实战路线 | [横向研究](product-design.md#comparison)嵌入对应问题。实战只在有可比记录时提供验证入口 | 只读源码无需密钥；切到岗位实验后能辨认模拟模型、实际 SDK 和是否联网 |

### 第一课的交付检查

用“两次都说我会继续搜索，为什么只有一次真的补搜”串联四种材料。

1. **先猜。** 并排显示同样的回复文字，让读者猜哪个会执行。切换“附带搜索指令”，只改一个变量，标明这是教学推演。
2. **看证据。** 揭开内容块，显示调用次数，定位到当前 DSH 对应分支。后续区分工具被请求、获准执行和结果写入，不把三个动作合并。
3. **做反例。** 只在可控教学代码里提供信号冲突案例。学员要能说明读哪一个字段，以及这一结论适用于哪个版本。
4. **查实战。** 在[岗位对照](job-research-agent.md#mechanism)检查第 3 步和第 4 步。原有两组样本同时改变指令和结束标志，不能声称已单独证明一个变量的因果作用。没有成对回放时，明确缺的证据。

**移交给 R02**　逐课记录所解决的问题、前置能力、最小代码变化、练习和下一课的动机。线上课名与仓库主题分列，合并、改号和没有独立对应章节的情况保留原样。我们自己的章节数量由实际学习问题决定。
