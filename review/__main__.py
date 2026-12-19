"""Inspect tool exposure and recover a test review in a second Harness runtime."""
import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import secrets
from tempfile import TemporaryDirectory
from xml.etree.ElementTree import ParseError

from deepseek_harness.errors import JsonRpcError

from real_loop import relay, runtime, serve
from .evidence import Evidence, require
from .offline import Reviewer
from .reports import compare, display, prepare

FIRST = "阅读当前目录 report.json，保留测试状态用于稍后复盘。只返回 run 字段原值。只读，不联网。"
RECALL = "仅凭会话历史回答上一份测试报告的 run 原值。没有记录就只返回 UNKNOWN。禁止调用工具。"
REVIEW = """工作区 report.json 已替换。请阅读新报告，和本会话最初的报告对比。只读，不联网。
只输出 JSON 对象，不带代码围栏。before、after 分别填旧、新 run 原值。另给五个用例编号数组：
fixed 为 fail 转 pass，regressed 为 pass 转 fail，persistent 为两次 fail，
unverified 为原先 fail 而本次 skip 或缺失，no_baseline 为本次 fail 而原先 skip 或缺失。
其他情况忽略，空数组也要保留。"""


def profiles(proxy, root, evidence, before):
    # Deliberately request the same read call even if the profile omits it.
    for profile in ("sdk", "sdk-minimal"):
        with runtime(proxy, root / "work", root / profile, profile) as h:
            evidence.run(h.start_session(), FIRST, profile)
        names = {t["name"] for t in evidence.data("request/header")[0]["header"].get("tools", [])}
        wire = evidence.requests[0][0]
        print(f"请求头 {len(names)} 项 | 出站 {len(wire)} 项 | read 可见 {'read' in wire} | bash 可见 {'bash' in wire}")
        require(names == wire, "请求头和出站工具名称集合不一致")
        calls = evidence.data("tool/call")
        require(len(calls) == 1 and calls[0]["name"] == "read", "未观察到指定的 read 调用")
        if profile == "sdk":
            require("read" in wire, "sdk 的工具清单有变化")
            evidence.verify_read(before["run"])
        else:
            msg = evidence.data("tool/result")[0]["message"]
            require("read" not in wire and msg["toolCallId"] == calls[0]["callId"]
                    and msg.get("isError") and "unknown tool" in str(msg["content"])
                    and all(not seen for _, seen, _ in evidence.requests),
                    "未得到预期的 unknown tool 错误，需重新核对当前 Profile")
            print("read 返回 unknown tool。清单中仍有其他工具，不能据此证明文件隔离。")


def verify_answer(text, before, after, expected):
    obj = json.loads(text)
    require(isinstance(obj, dict) and obj.get("before") == before["run"]
            and obj.get("after") == after["run"], "报告编号缺失或前后顺序错误")
    for field, ids in expected.items():
        values = obj.get(field)
        require(isinstance(values, list) and all(isinstance(v, str) for v in values)
                and sorted(values) == ids, f"模型分类与本地比较不符，检查 {field}")


def sessions(proxy, root, evidence, before, after, expected):
    work, home = root / "work", root / "home"
    path = work / "report.json"
    old = before["run"]
    with runtime(proxy, work, home) as h:
        original = h.start_session()
        answer = evidence.run(original, FIRST, "1 建立基线")
        baseline_ids = evidence.verify_read(old)
        require(answer == old, "首轮回答没有准确引用编号")
        path.unlink()
        for session, same in ((original, True), (h.start_session(), False)):
            title = "2 删除报告后在原会话追问" if same else "3 相同工作区开新会话"
            answer = evidence.run(session, RECALL, title)
            visible = old in evidence.requests[0][1]
            print("首次请求携带旧编号", visible, "| 工具调用", len(evidence.data("tool/call")))
            require((session.id == original.id) == same and visible == same
                    and not evidence.data("tool/call") and answer == (old if same else "UNKNOWN"),
                    "追问未满足历史可见性、零工具调用或答案要求")

    path.write_text(json.dumps(after), encoding="utf-8")
    with runtime(proxy, work, home) as h:
        missing = "session-" + secrets.token_hex(16)
        try:
            h.resume_session(missing)
        except JsonRpcError as exc:
            if "not found" not in exc.message.lower() or missing not in exc.message:
                raise
            print("\n4 新 Runtime 恢复未知 ID 被拒绝，未另建会话")
        else:
            raise ValueError("未知会话恢复未被拒绝")

        restored = h.resume_session(original.id)
        answer = evidence.run(restored, REVIEW, "5 恢复原会话，复盘第二份报告")
        first_pairs = evidence.requests[0][2]
        require(restored.id == original.id and any((cid, old) in first_pairs for cid in baseline_ids),
                "恢复后的首次请求没有携带原始工具调用的结果")
        print("首个请求含原会话工具结果，调用 ID 与旧编号均匹配")
        evidence.verify_read(after["run"])
        verify_answer(answer, before, after, expected)
        print("两次报告编号和五类变化与本地复核一致")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("topic", choices=["sessions", "profiles"], nargs="?", default="sessions")
    parser.add_argument("--junit", nargs=2, metavar=("BEFORE", "AFTER"), help="两份可信 JUnit XML")
    parser.add_argument("--live", action="store_true", help="连接 DeepSeek 官方 API，按用量计费")
    args = parser.parse_args()
    key = os.environ.pop("DEEPSEEK_API_KEY", "").strip()
    if args.junit and args.topic == "profiles":
        parser.error("工具清单对照使用内置数据，不需要报告")
    if args.live and args.topic == "profiles":
        parser.error("工具清单对照必须固定模型动作，只支持离线模式")
    if args.live and not key:
        parser.error("请设置 DEEPSEEK_API_KEY，未发送请求")
    labels, before, after = prepare(args.junit)
    expected = compare(before, after)
    if args.topic == "sessions":
        display(labels, expected)
    evidence = Evidence((before["run"], after["run"]))
    with ExitStack() as stack:
        root = Path(stack.enter_context(TemporaryDirectory()))
        work = root / "work"
        work.mkdir()
        (work / "report.json").write_text(json.dumps(before), encoding="utf-8")
        port = None
        if not args.live:
            print("离线对照 | 模拟模型，真实 Harness")
            mock = stack.enter_context(serve(Reviewer))
            mock.trace, mock.case = [], "review"
            port = mock.server_port
        else:
            print("在线实验 | DeepSeek 官方模型")
        proxy = stack.enter_context(relay(key if args.live else "local-only", port, evidence.observe))
        if args.topic == "profiles":
            profiles(proxy, root, evidence, before)
        else:
            sessions(proxy, root, evidence, before, after, expected)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, ParseError, OSError, JsonRpcError) as exc:
        raise SystemExit(f"实验未通过：{exc if isinstance(exc, ValueError) else type(exc).__name__}") from None
    print("PASS")
