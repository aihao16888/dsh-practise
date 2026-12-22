"""Controlled contrast. The local endpoint supplies model blocks, never drives the loop."""
import json

from agent_loop import feedback
from jobs.evidence import digest
from jobs.gateway import Gateway
from jobs.offline import CAMPUS, SECOND, Fixture
from jobs.runner import run
from real_loop import serve

WORDS = "我会继续搜索"


def replay(record):
    """Project the trace onto the fields needed to follow calls and outbound requests."""
    return {
        "internal": record.get("internal", []), "replies": record.get("replies", []),
        "runtime": record.get("runtime"), "engine": record.get("engine", "bundled"),
        "instruction": record.get("instruction", ""), "sdk": record.get("sdk"),
        "steps": record.get("steps", []), "finish": record.get("finish"),
        "calls": [{key: call[key] for key in (
            "id", "step", "tool", "request", "state", "error", "error_kind", "sources", "characters", "terms",
            "event_ms", "call_seq", "result_seq") if key in call}
            | {"args": {k: v for k, v in call["args"].items() if k in ("url", "queries")}
               if isinstance(call["args"], dict) else {}} for call in record.get("calls", [])],
        "requests": [{"tools": row["tools"], "results": list(row["results"])}
                     for row in record.get("requests", [])],
    }


class Contrast(Fixture):
    def reply_blocks(self, requests):
        blocks, stop = super().reply_blocks(requests)
        if len(requests) != 3:
            return blocks, stop
        incoming = feedback(requests[-1])
        if len(incoming) != 1 or CAMPUS not in str(incoming[0]["content"]):
            raise ValueError("第 3 次请求缺少校招详情")
        self.server.detail = digest(incoming)
        text = ({"type": "text", "text": ""}, {"type": "text_delta", "text": WORDS})
        if self.server.with_call:
            return [text, *blocks], stop
        return [text], "end_turn"


def check_internal(record):
    """Require a contiguous event stream and correlate by call ID, never by completion order."""
    events = record.get("internal", [])
    if not events and record.get("engine") != "npm":
        return
    if not events or [e["seq"] for e in events] != list(range(1, len(events) + 1)):
        raise ValueError("运行时记录缺失")
    tools = {e["tool"] for e in events if e["kind"] == "register"}
    providers = {e["provider"] for e in events if e["kind"] in ("registerSearch", "registerFetch")}
    if tools != {"web_fetch", "web_search"} or providers != {"deepseek-search-api", "deepseek-fetch-api"}:
        raise ValueError("启动阶段的网页工具或服务注册记录不完整")
    loops = [(e["step"], e["end"], e["pending"]) for e in events if e["kind"] == "loop"]
    if loops != [(i, "completed" if i == record["steps"][-1] else None, 0) for i in record["steps"]]:
        raise ValueError("循环退出状态与对照实验不一致")
    decisions = [dict(step=e["step"], text=e["text"], ids=e["ids"]) for e in events if e["kind"] == "decision"]
    if decisions != record["replies"]:
        raise ValueError("模型回复与内部工具判断不一致")
    sent = [e["results"] for e in events if e["kind"] == "assemble"]
    if sent != [list(req["results"]) for req in record["requests"]]:
        raise ValueError("会话投影和出站请求不一致")
    for call in record["calls"]:
        if call.get("state") != "已回填" or call.get("request") != call["step"] + 1:
            raise ValueError("工具结果未出现在预期请求中")
        path = [e for e in events if e.get("id") == call["id"]]
        action = "search" if call["tool"] == "web_search" else "fetch"
        if [e["kind"] for e in path] != ["lookup", "invoke", action, "provider", "http", "response", "append"]:
            raise ValueError("工具调用内部路径不完整")
        if (not path[0]["found"] or path[1]["tool"] != call["tool"]
                or path[3]["provider"] != f"deepseek-{action}-api"
                or path[4]["path"] != f"/v1/tools/{action}" or path[5]["status"] != 200
                or path[6]["callSeq"] != call["call_seq"] or path[6]["error"]):
            raise ValueError("运行时与 SDK 调用证据不符")


def compare():
    records = []
    for with_call in (False, True):
        record = {}
        with serve(Contrast) as local:
            local.first, local.trace, local.case, local.with_call = CAMPUS, [], "jobs", with_call
            try:
                run(Gateway("local-only", "deepseek-flash", local.server_port), "深圳", None, 1, record)
            except json.JSONDecodeError as error:
                if with_call or error.doc != WORDS:
                    raise
            else:
                if not with_call or [job["url"] for job in record["report"]["included"]] != [SECOND]:
                    raise ValueError("报告未按预期分流")
            detail = local.detail
        expected = ["web_search", "web_fetch"] * (2 if with_call else 1)
        if (record["finish"] != "completed" or len(record["requests"]) != len(expected) + 1
                or [c["tool"] for c in record["calls"]] != expected
                or not record["replies"][2]["text"]
                or len(record["replies"][2]["ids"]) != int(with_call)):
            raise ValueError("实际路径不符合对照实验")
        check_internal(record)
        records.append(dict(replay(record), detail=detail, words=WORDS, report=record.get("report")))
    if records[0]["detail"] != records[1]["detail"]:
        raise ValueError("两组收到的详情不相同")
    return {"plain": records[0], "search": records[1]}
