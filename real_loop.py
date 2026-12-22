"""DSH Practise 01B: observe tool results on the wire without logging request bodies."""
import argparse
import http.client
import json
import os
import secrets
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness

MODEL = "deepseek-flash"
PROMPT = ("根据工作区的项目资料生成一份简短的 Markdown 项目说明。"
          "说明项目用途、入口文件和本次构建标识，原样引用构建标识。"
          "只读取当前目录中的资料，不修改文件，不联网。直接返回 Markdown。")


def api_key(name="DEEPSEEK_API_KEY"):
    """取密钥：环境变量优先，缺失时读仓库根目录 .env。取到的值从环境中移除。"""
    value = os.environ.pop(name, "").strip()
    if value:
        return value
    try:
        lines = Path(__file__).with_name(".env").read_text(encoding="utf-8-sig").splitlines()
    except (OSError, UnicodeError):
        return ""
    for line in lines:
        line = line.strip().removeprefix("export ")
        if line.startswith("#") or "=" not in line:
            continue
        key, _, val = line.partition("=")
        if key.strip() == name:
            return val.split("#", 1)[0].strip().strip("'\"").strip()
    return ""


@contextmanager
def serve(handler):
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield server
        finally:
            server.shutdown()
            thread.join()


def summarize(body, marker):
    messages = body["messages"]
    results = {}
    for msg in messages:
        blocks = msg.get("content")
        if isinstance(blocks, list):
            for b in blocks:
                if isinstance(b, dict) and b.get("type") == "tool_result":
                    results[b["tool_use_id"]] = (
                        not b.get("is_error") and marker in str(b.get("content")))
    return len(messages), results, marker in str(body)


class Relay(BaseHTTPRequestHandler):
    """Only forward authenticated local requests to one fixed model endpoint."""
    def log_message(self, *args):
        pass

    def do_POST(self):
        s = self.server
        if self.path != "/v1/messages" or self.headers.get("x-api-key") != s.token:
            return self.send_error(403)
        raw = self.rfile.read(int(self.headers["Content-Length"]))
        body = json.loads(raw)
        if body.get("model") != MODEL:
            return self.send_error(400, "Unexpected model")
        s.observe(body)
        headers = {"content-type": "application/json", "x-api-key": s.key,
                   "anthropic-version": self.headers.get("anthropic-version", "2023-06-01")}
        conn = s.connect()
        try:
            conn.request("POST", s.route, raw, headers)
            response = conn.getresponse()
            print("上游 HTTP", response.status, flush=True)
            self.send_response(response.status)
            self.send_header("Content-Type", response.getheader("Content-Type", "text/event-stream"))
            self.end_headers()
            while chunk := response.read1(65536):
                self.wfile.write(chunk)
        finally:
            conn.close()


def verify(result, trace, marker):
    calls, successful = set(), set()
    ended = False
    for event in result.events:
        kind, data = event["type"], event["data"]
        if kind == "turn/end":
            ended = data.get("reason", {}).get("kind") == "completed"
            print(kind, data.get("reason", {}).get("kind"))
        elif kind in ("step/start", "step/end", "assistant/message"):
            print(kind, data.get("step", ""))
        elif kind == "tool/call":
            calls.add(data["callId"])
            print("调用", data["name"], data["callId"])
        elif kind == "tool/result":
            msg = data["message"]
            cid = msg["toolCallId"]
            found = marker in str(msg["content"])
            if cid and cid in calls and found and not msg.get("isError"):
                successful.add(cid)
            print("返回", cid, "包含标识", found)
    linked = {cid for _, results, _ in trace[1:] for cid, ok in results.items()
              if ok and cid in successful}
    answer = result.final_response or ""
    print("结束", result.finish_reason, "| 回填匹配 ID", sorted(linked))
    checks = {
        "首次请求不含构建标识": bool(trace) and not trace[0][2],
        "成功工具结果包含标识": bool(successful),
        "同一调用结果进入后续请求": bool(linked),
        "回答包含标识": marker in answer,
        "收到正常结束事件": ended and result.finish_reason == "completed",
    }
    for label, ok in checks.items():
        print("PASS" if ok else "FAIL", label)
    return all(checks.values())


@contextmanager
def relay(key, offline, observe):
    """One observer per experiment. Only the relay receives the upstream key."""
    with serve(Relay) as proxy:
        proxy.observe = observe
        proxy.key, proxy.token = key, secrets.token_hex(32)
        proxy.route = "/anthropic/v1/messages"
        proxy.connect = lambda: http.client.HTTPSConnection("api.deepseek.com", timeout=90)
        if offline is not None:
            proxy.route = "/v1/messages"
            proxy.connect = lambda: http.client.HTTPConnection("127.0.0.1", offline, timeout=10)
        yield proxy


def runtime(proxy, work, home, profile="sdk"):
    return DeepSeekHarness(cwd=str(work), runtime_cwd=str(work),
                           dsh_home=str(home), profile=profile,
                           provider="deepseek-official", model=MODEL,
                           base_url=f"http://127.0.0.1:{proxy.server_port}",
                           api_key=proxy.token, request_timeout_seconds=180)


def run(key, offline=None):
    marker = "V2-" + secrets.token_hex(8)
    trace = []

    def observe(body):
        if not trace:
            print("模型", MODEL, "| 可选工具", ", ".join(t["name"] for t in body.get("tools", [])), flush=True)
        summary = summarize(body, marker)
        trace.append(summary)
        count, results, seen = summary
        print(f"请求 {len(trace)} | 消息 {count} | 历史工具结果 {list(results)} | 标识可见 {seen}",
              flush=True)

    with TemporaryDirectory() as temp, relay(key, offline, observe) as proxy:
        work = Path(temp) / "work"
        work.mkdir()
        metadata = {"project": "Echo", "purpose": "输出输入文本", "entry": "echo.py",
                    "build": marker}
        (work / "versions.json").write_text(json.dumps(metadata), encoding="utf-8")
        (work / "echo.py").write_text("print(input())\n", encoding="utf-8")
        print("任务", PROMPT, flush=True)
        with runtime(proxy, work, Path(temp) / "home") as harness:
            result = harness.run(PROMPT)
        passed = verify(result, trace, marker)
        if offline is None:
            print(result.final_response or "无最终回答")
        return passed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="调用官方 API，按用量计费")
    if parser.parse_args().live:
        key = api_key()
        if not key:
            raise SystemExit("请先设置 DEEPSEEK_API_KEY，或在项目根目录 .env 中配置")
        ok = run(key)
    else:
        from agent_loop import Endpoint
        print("离线对照，仅验证调用链")
        with serve(Endpoint) as mock:
            mock.trace = []
            ok = run("local-only", mock.server_port)
    print("PASS" if ok else "FAIL")
    raise SystemExit(0 if ok else 1)
