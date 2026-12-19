# Nexus · 智汇中台

Nexus 是用 Python 系统学习 DeepSeek Harness 的公开实践项目。用模拟业务任务观察运行过程，再依据实验结果设计面向业务系统的 Agent 服务。

## 第一个问题

用户只给出文件编号，助手怎样得到一条只有文件里才有的版本记录？

第一轮实验用 Python SDK 发起一次任务。每次运行都生成一份带随机校验码的模拟版本表。沿同一次会话依次检查工具调用、对应结果、后续模型输入、最终回答和结束事件。看不到的环节标为待验证。

实验代码与运行方法见 [test 分支](https://github.com/aihao16888/nexus/tree/test)。后续依次研究同会话追问、重启恢复和异常处理。

## 公开材料范围

只使用合成数据。凭据、原始会话、个人配置和真实业务材料留在本地。发布实验结论时注明版本、复现步骤和证据缺口。

## 实验 01 · 工具结果怎样进入下一次模型请求

在 test 分支的仓库根目录执行。验证环境为 Python 3.12，SDK 和配套运行时均为 0.3.0rc2。只需本机回环端口，无需配置模型密钥。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install deepseek-harness-sdk==0.3.0rc2
.venv/bin/python agent_loop.py
```

先读 [agent_loop.py](agent_loop.py) 的 main，再读 Endpoint.do_POST。main 每次生成带随机码的版本表，调用一次 harness.run。Endpoint 模拟模型，第一轮固定请求 read，第二轮从收到的消息中提取版本和校验码。SDK、运行时和文件读取均实际执行。

| 观察点 | 本次结果 |
|---|---|
| 第一次请求 | 1 条消息，包含 read 工具定义，未携带随机码 |
| 工具执行 | tool/call 与 tool/result 通过同一 callId 关联，结果包含随机码 |
| 第二次请求 | 3 条消息，最后一条含对应的 tool_result 和随机码 |
| 结束 | 答案与文件匹配，收到 turn/end，状态为 completed |

六项检查全部通过时退出码为 0。脚本只打印请求路径、请求序号、消息数和检查结论。

**失败对照**：把工具入参 file_path 改成 path 时，读文件返回参数错误。模拟端随后返回 missing，任务仍显示 completed。检查结果内容才能识别这次失败。

本实验验证工具结果回填。模型选工具的决定由脚本指定，真实模型能否自主选中 read 仍待单独验证。
