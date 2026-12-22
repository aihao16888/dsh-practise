"""Trace a real Harness file read using a scripted local model endpoint."""
import argparse
import json
import re
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness

PROMPT = "请用 read 读取 versions.json，回答文件 10086 的最新版本与校验码。"
CALL = "call_dsh_01"
RETRY = "call_dsh_02"
CASES = {
    "direct": "A 直接回答",
    "read": "B 正确调用 read",
    "error": "C 参数错误后直接回答",
    "repair": "D 收到错误后请求更正参数",
}


def feedback(body):
    """Only inspect the newest message, never a previous step's result."""
    content = body["messages"][-1]["content"]
    if not isinstance(content, list):
        return []
    return [b for b in content if b.get("type") == "tool_result"]


class Endpoint(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        requests = self.server.trace
        requests.append(body)
        if not hasattr(self.server, "case"):
            print(self.path, len(requests), len(body["messages"]))
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()

        def emit(kind, **data):
            payload = json.dumps(dict(type=kind, **data))
            self.wfile.write(f"event: {kind}\ndata: {payload}\n\n".encode())

        emit("message_start", message=dict(id=f"msg_{len(requests)}", type="message",
             role="assistant", model=body["model"], content=[], stop_reason=None,
             stop_sequence=None, usage=dict(input_tokens=1, output_tokens=0)))
        blocks, stop = self.reply_blocks(requests)
        for i, (block, delta) in enumerate(blocks):
            emit("content_block_start", index=i, content_block=block)
            emit("content_block_delta", index=i, delta=delta)
            emit("content_block_stop", index=i)
        emit("message_delta", delta=dict(stop_reason=stop, stop_sequence=None), usage=dict(output_tokens=1))
        emit("message_stop")

    def reply_blocks(self, requests):
        block, delta, stop = self.reply(requests)
        return [(block, delta)], stop

    def reply(self, requests):
        body = requests[-1]
        case = getattr(self.server, "case", "read")
        returned = feedback(body)
        # Script only model decisions. Harness owns the loop and tool execution.
        first_call = len(requests) == 1 and case != "direct"
        repair = case == "repair" and len(requests) == 2 and any(
            b["tool_use_id"] == CALL and b.get("is_error") for b in returned
        )
        if first_call or repair:
            stop = "tool_use"
            field = "path" if first_call and case in ("error", "repair") else "file_path"
            block = dict(type="tool_use", id=RETRY if repair else CALL, name="read", input={})
            delta = dict(type="input_json_delta", partial_json=json.dumps({field: "versions.json"}))
        else:
            stop = "end_turn"
            block = dict(type="text", text="")
            match = re.search(r'V[0-9]+-[a-f0-9]{16}', str(returned))
            delta = dict(type="text_delta", text=match.group() if match else "missing")
        return block, delta, stop


def run_case(case, work, home):
    with ThreadingHTTPServer(("127.0.0.1", 0), Endpoint) as server:
        server.trace = []
        server.case = case
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with DeepSeekHarness(cwd=str(work), runtime_cwd=str(work), dsh_home=str(home),
                                 base_url=f"http://127.0.0.1:{server.server_port}",
                                 api_key="local-only", request_timeout_seconds=15) as harness:
                result = harness.run(PROMPT)
        finally:
            server.shutdown()
            thread.join()
        return result, server.trace


def check_case(case, result, trace, latest, *, verbose=True):
    """Compare SDK events with the actual HTTP input of the next step."""
    expected = {
        "direct": [],
        "read": [(CALL, "file_path")],
        "error": [(CALL, "path")],
        "repair": [(CALL, "path"), (RETRY, "file_path")],
    }[case]

    def events(kind):
        return [e["data"] for e in result.events if e["type"] == kind]

    steps = [e["step"] for e in events("step/start")]
    calls = events("tool/call")
    results = events("tool/result")
    decisions = []
    for i, response in enumerate(events("assistant/message")):
        tools = [b for b in response["message"]["content"] if b["type"] == "tool-call"]
        decisions.append([b["id"] for b in tools])
        action = ", ".join(f"{b['name']}({b['arguments']}) [{b['id']}]" for b in tools)
        if i < len(trace):
            body = trace[i]
            incoming = [f"{b['tool_use_id']} {'错误' if b.get('is_error') else '成功'}"
                        for b in feedback(body)]
            print(f"  请求 {i + 1} | {len(body['messages'])} 条消息 | "
                  f"收到 {', '.join(incoming) or '原始问题'}")
        print(f"  Step {response['step']} | 模拟模型返回 {action or '文本，无工具调用'}")
        for outcome in results:
            if outcome["step"] == response["step"]:
                status = outcome.get("error", {}).get("code", "成功")
                print(f"  Harness | {outcome['message']['toolCallId']} → {status}")

    first = trace[0] if trace else {}
    correct = result.final_response == latest
    print(f"  请求 {len(trace)} 次 | Step {len(steps)} 个 | 工具调用 {len(calls)} 次"
          f" | {result.finish_reason} | 答案{'正确' if correct else '未命中'}")
    ids = [cid for cid, _ in expected]
    matched = len(calls) == len(results) == len(expected)
    forwarded = len(trace) == len(expected) + 1
    for i, (cid, field) in enumerate(expected):
        failed = field == "path"
        if i < len(calls) and i < len(results):
            call, outcome = calls[i], results[i]
            msg = outcome["message"]
            matched &= (
                call["name"] == "read" and call["callId"] == msg["toolCallId"] == cid
                and call["step"] == outcome["step"] == i + 1
                and json.loads(call["arguments"]) == {field: "versions.json"}
                and bool(msg.get("isError")) == failed
                and (outcome.get("error", {}).get("code") == "INVALID_ARGS"
                     if failed else latest in str(msg["content"]))
            )
            if i + 1 < len(trace):
                forwarded &= any(
                    b["tool_use_id"] == cid and bool(b.get("is_error")) == failed
                    and b["content"] == msg["content"] for b in feedback(trace[i + 1])
                )

    checks = {
        "首次请求提供 read 且未含答案":
            any(t["name"] == "read" for t in first.get("tools", [])) and latest not in str(first),
        "模型决策与执行步骤符合预期":
            steps == list(range(1, len(expected) + 2))
            and decisions == [[cid] for cid in ids] + [[]]
            and [e["step"] for e in events("step/end")] == steps,
        "工具调用与结果数量、编号和参数符合预期": matched,
        "请求次数及工具结果回填符合预期": forwarded,
        "回答符合本组预期":
            result.final_response == (latest if case in ("read", "repair") else "missing"),
        "本轮正常结束": len(events("turn/start")) == len(events("turn/end")) == 1
            and events("turn/end")[0]["reason"]["kind"] == result.finish_reason == "completed",
    }
    for label, ok in checks.items():
        if verbose or not ok:
            print("PASS" if ok else "FAIL", label)
    return all(checks.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", action="store_true", help="离线对比四种模型响应")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        work = Path(temp) / "work"
        work.mkdir()
        latest = "V2-" + secrets.token_hex(8)
        (work / "versions.json").write_text(json.dumps({"10086": ["V1", latest]}))
        passed = True
        for case in CASES if args.compare else ["read"]:
            print(f"\n{CASES[case]} | 一次 harness.run()", flush=True)
            result, trace = run_case(case, work, Path(temp) / case)
            passed &= check_case(case, result, trace, latest, verbose=not args.compare)
        if not passed:
            raise SystemExit(1)
        if args.compare:
            print("\nA/B：同样提供 read，只有模型请求调用时才出现工具执行。")
            print("C/D：两组都收到参数错误，只有 D 的模型再次请求 read。")
            print("四组都正常结束，只有 B、D 得到了文件中的随机值。")


if __name__ == "__main__":
    main()
