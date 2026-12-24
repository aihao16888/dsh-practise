"""Local browser entry point for the same SDK experiment as python -m jobs."""
import json
import subprocess
import sys
import threading
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from jobs.experiment import compare, replay
from jobs.offline import CAMPUS, SOCIAL
from jobs.probe import ROOT, installed
from jobs.runner import DEFAULT_ROLE, execute
from real_loop import api_key

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
# Only serve declared public assets, never repository files or run records.
ASSETS = {
    "/learn/": ("learn/index.html", "text/html"),
    "/learn/site.css": ("learn/site.css", "text/css"),
    "/learn/topics.js": ("learn/topics.js", "text/javascript"),
    "/learn/course.js": ("learn/course.js", "text/javascript"),
    "/learn/source.js": ("learn/source.js", "text/javascript"),
    "/learn/chapters.js": ("learn/chapters.js", "text/javascript"),
    "/learn/lab.js": ("learn/lab.js", "text/javascript"),
    "/learn/diagrams.js": ("learn/diagrams.js", "text/javascript"),
    "/learn/mainline.js": ("learn/mainline.js", "text/javascript"),
    "/course/mainline/trace.js": ("../course/mainline/trace.js", "text/javascript"),
    "/course/mainline/sources.js": ("../course/mainline/sources.js", "text/javascript"),
    "/learn/site.js": ("learn/site.js", "text/javascript"),
    "/course/s01/loop.js": ("../course/s01/loop.js", "text/javascript"),
    **{
        f"/course/s{n:02}/{name}": (f"../course/s{n:02}/{name}", mime)
        for n in range(1, 21)
        for name, mime in [("README.md", "text/plain"), ("source.json", "application/json"),
                           ("simulation.json", "application/json")]
    },
    "/": ("index.html", "text/html"),
    "/style.css": ("style.css", "text/css"),
    "/source/reader.css": ("source/reader.css", "text/css"),
    "/source/guide.js": ("source/guide.js", "text/javascript"),
    "/source/reader.js": ("source/reader.js", "text/javascript"),
    "/source/model.js": ("source/model.js", "text/javascript"),
    "/source/diagram.js": ("source/diagram.js", "text/javascript"),
    "/trace.js": ("trace.js", "text/javascript"),
    "/examples/viewer.js": ("examples/viewer.js", "text/javascript"),
    "/app.js": ("app.js", "text/javascript"),
    "/mechanism.js": ("mechanism.js", "text/javascript"),
    "/mechanism.css": ("mechanism.css", "text/css"),
    "/ui.js": ("ui.js", "text/javascript"),
    "/workbench.js": ("workbench.js", "text/javascript"),
    "/examples/": ("examples/index.html", "text/html"),
    "/examples/style.css": ("examples/style.css", "text/css"),
    "/examples/inspector.js": ("examples/inspector.js", "text/javascript"),
}


def options(data):
    if not isinstance(data, dict):
        raise ValueError
    mode = data.get("mode")
    # Older clients send a short role. The workbench submits a multiline task.
    if "task" in data:
        instruction = data["task"]
        if (not isinstance(instruction, str) or not 1 <= len(instruction.strip()) <= 800
                or not all(c.isprintable() or c in "\n\r\t" for c in instruction)):
            raise ValueError
        instruction = instruction.strip()
        role = DEFAULT_ROLE
    else:
        instruction = ""
        role = data.get("role", DEFAULT_ROLE)
        if not isinstance(role, str) or not role.isprintable() or not 1 <= len(role.strip()) <= 50:
            raise ValueError
    args = dict(city="深圳", role=role.strip(), years=None, instruction=instruction)
    if mode in ("demo", "social") and set(data) <= {"mode", "task"}:
        return dict(args, target=1, first=CAMPUS if mode == "demo" else SOCIAL)
    if (mode != "live" or set(data) not in ({"mode", "role", "target"}, {"mode", "task", "target"})
            or type(data["target"]) is not int or not 1 <= data["target"] <= 5):
        raise ValueError
    return dict(args, target=data["target"])


def local_key():
    """Read only the expected key, without evaluating a shell or loading unrelated secrets."""
    return api_key()


def mac_key():
    # Never send the upstream key through the page, argv or trace.
    script = '''text returned of (display dialog "请输入 DeepSeek API Key，仅本次搜索使用。"
        default answer "" with hidden answer with title "深圳岗位搜索"
        buttons {"取消", "搜索"} default button "搜索" cancel button "取消")'''
    result = subprocess.run(["/usr/bin/osascript", "-e", " ".join(script.splitlines())],
                            capture_output=True, text=True, timeout=120)
    return result.stdout.strip() if result.returncode == 0 else ""


def failure(record):
    for row in reversed(record.get("http", [])):
        status = row["status"]
        api = {"messages": "模型服务", "search": "搜索服务", "fetch": "网页读取服务"}.get(
            row["path"].split("/")[-1], "上游服务")
        if status in (401, 403):
            return f"{api} 返回 {status}，请核对密钥和接口权限。"
        if status == 402:
            return "服务余额不足，请检查 DeepSeek 账户。"
        if status == 429:
            return "调用频率受限，请稍后重试。"
        if "error" in row or isinstance(status, int) and status >= 400:
            return f"{api} 请求失败（{status}），请检查网络和服务状态。"
    if record.get("stopped"):
        return record["stopped"]
    if record.get("failure") == "ValueError":
        return record["reason"]
    return "本次未能完成校验，请检查本地运行记录。"


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, status, body, mime="application/json"):
        if isinstance(body, dict):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("Referrer-Policy", "no-referrer")
        if body is not None:
            self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body is not None:
            self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != self.server.host:
            return self.respond(403, {})
        if self.path == "/excerpts.json":
            return self.respond(200, (ROOT / "excerpts.json").read_bytes())
        if self.path == "/experiment":
            return self.respond(200, (ROOT / "sample.json").read_bytes())
        if self.path == "/config":
            return self.respond(200, {"observer": installed(), "configured": bool(self.server.key), "mac": sys.platform == "darwin"})
        if self.path not in ASSETS:
            return self.respond(404, {})
        filename, mime = ASSETS[self.path]
        self.respond(200, (FRONTEND / filename).read_bytes(), mime)

    def event(self, **fields):
        try:
            self.wfile.write((json.dumps(fields) + "\n").encode())
        except OSError:
            pass  # A closed tab must not interrupt trace persistence.

    def do_POST(self):
        if (self.path not in ("/search", "/experiment") or self.headers.get("Host") != self.server.host
                or self.headers.get("Origin") != "http://" + self.server.host
                or self.headers.get_content_type() != "application/json"
                or self.headers.get("X-Jobs") != "1"):
            return self.respond(403, {"error": "请从本机的搜索页面发起请求。"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 12288:
                raise ValueError
            payload = json.loads(self.rfile.read(size))
            if self.path == "/experiment":
                if payload != {}:
                    raise ValueError
            else:
                args = options(payload)
        except ValueError:
            return self.respond(400, {"error": "请检查任务内容（1 到 800 字）和期望岗位数。"})
        if not self.server.busy.acquire(blocking=False):
            return self.respond(409, {"error": "已有任务运行中，请等待完成。"})
        try:
            if self.path == "/experiment":
                try:
                    return self.respond(200, compare())
                except Exception:
                    traceback.print_exc()
                    return self.respond(500, {"error": "离线实验未通过，请检查本机运行时和终端输出。"})
            self.respond(200, None, "application/x-ndjson")
            if "first" not in args:
                key = self.server.key
                if not key and sys.platform == "darwin":
                    self.event(status="请在 Mac 弹窗中输入密钥")
                    key = mac_key()
                if not key:
                    return self.event(error="未提供 DeepSeek 密钥，本次没有联网。可先运行离线演示。")
                args["key"] = key
            self.event(status="正在启动 Harness")
            record, path = execute(**args, model="deepseek-flash",
                                   progress=lambda name: self.event(tool=name))
            meta = dict(path=str(path), requests=len(record.get("requests", [])), trace=replay(record))
            if record["verified"]:
                self.event(report=record["report"], **meta)
            else:
                self.event(error=failure(record), **meta)
        except subprocess.TimeoutExpired:
            self.event(error="密钥输入超时，请重新发起搜索。")
        except Exception:
            traceback.print_exc()  # 保留排查现场，页面只显示简短原因。
            self.event(error="本地运行异常，请检查 SDK 安装和目录写入权限。")
        finally:
            self.server.busy.release()


def server(key=""):
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    httpd.host = f"127.0.0.1:{httpd.server_port}"
    httpd.key = key
    httpd.busy = threading.Lock()
    return httpd


if __name__ == "__main__":
    with server(local_key()) as httpd:
        url = "http://" + httpd.host + "/learn/"
        print("Learn DeepSeek Harness", url, "  保持窗口打开，按 Ctrl+C 退出。", flush=True)
        webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
