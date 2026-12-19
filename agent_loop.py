"""Trace a real Harness file read using a scripted local model endpoint."""
import json
import re
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness

PROMPT = "请用 read 读取 versions.json，回答文件 10086 的最新版本与校验码。"
CALL = "call_nexus_01"


class Endpoint(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        requests = self.server.trace
        requests.append(body)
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
        if len(requests) == 1:
            stop = "tool_use"
            block = dict(type="tool_use", id=CALL, name="read", input={})
            delta = dict(type="input_json_delta", partial_json=json.dumps({"file_path": "versions.json"}))
        else:
            stop = "end_turn"
            block = dict(type="text", text="")
            match = re.search(r'V[0-9]+-[a-f0-9]{16}', str(body["messages"][-1]))
            delta = dict(type="text_delta", text=match.group() if match else "missing")
        emit("content_block_start", index=0, content_block=block)
        emit("content_block_delta", index=0, delta=delta)
        emit("content_block_stop", index=0)
        emit("message_delta", delta=dict(stop_reason=stop, stop_sequence=None), usage=dict(output_tokens=1))
        emit("message_stop")

def main():
    with TemporaryDirectory() as temp, ThreadingHTTPServer(("127.0.0.1", 0), Endpoint) as server:
        work = Path(temp) / "work"
        work.mkdir()
        latest = "V2-" + secrets.token_hex(8)
        (work / "versions.json").write_text(json.dumps({"10086": ["V1", latest]}))
        server.trace = []
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with DeepSeekHarness(cwd=str(work), dsh_home=str(Path(temp) / "home"),
                                 base_url=f"http://127.0.0.1:{server.server_port}",
                                 api_key="local-only", request_timeout_seconds=15) as harness:
                result = harness.run(PROMPT)
        finally:
            server.shutdown()
        if len(server.trace) != 2:
            raise RuntimeError("Expected exactly two model requests")
        first, second = server.trace
        names = [event["type"] for event in result.events]
        calls = [e["data"] for e in result.events if e["type"] == "tool/call"]
        outputs = [e["data"]["message"] for e in result.events if e["type"] == "tool/result"]
        checks = {
            "first request exposes read and omits answer":
                any(t["name"] == "read" for t in first["tools"]) and latest not in str(first),
            "read called": len(calls) == 1 and calls[0]["name"] == "read" and calls[0]["callId"] == CALL,
            "matching result": len(outputs) == 1 and outputs[0]["toolCallId"] == CALL
                and latest in str(outputs[0]["content"]),
            "second request includes successful result": any(
                b.get("type") == "tool_result" and b.get("tool_use_id") == CALL
                and not b.get("is_error") and latest in str(b["content"])
                for b in second["messages"][-1]["content"]
            ),
            "final answer matches": result.final_response == latest,
            "turn finished": "turn/end" in names and result.finish_reason == "completed",
        }
        for label, ok in checks.items():
            print("PASS" if ok else "FAIL", label)
        if not all(checks.values()):
            raise SystemExit(1)


if __name__ == "__main__":
    main()
