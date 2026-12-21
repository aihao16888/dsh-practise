"""Observe Messages and the two Web APIs without giving dsh the upstream key."""
import http.client
import json
import secrets
import threading
import time
from collections import Counter
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit

from jobs.evidence import snapshot

MODEL = "/v1/messages"
SEARCH = "/v1/tools/search"
FETCH = "/v1/tools/fetch"
LIMITS = {MODEL: 16, SEARCH: 3, FETCH: 10}


class Gateway:
    def __init__(self, key, model, fixture_port=None):
        if not key and not fixture_port:
            raise ValueError("缺少密钥")
        self.key = key
        self.model = model
        self.fixture_port = fixture_port
        self.token = secrets.token_hex(32)
        self.counts = Counter()
        self.sources = set()
        self.requests = []
        self.http = []
        self.lock = threading.Lock()
        self.start = time.monotonic()
        self.stopped = None

    def accept(self, path, body):
        with self.lock:
            if self.stopped:
                return False
            if self.counts[path] >= LIMITS[path] or time.monotonic() - self.start >= 240:
                self.stopped = "达到请求数或时间限制"
                return False
            if path == MODEL:
                row = snapshot(body)
                self.requests.append(row)
                if body.get("model") != self.model or row["tools"] != ["web_fetch", "web_search"]:
                    self.stopped = "模型或工具清单不符，请检查版本和 web.yml"
                    return False
                print(f"R{len(self.requests)} 工具 {row['tools']} 回填 {list(row['results'])}", flush=True)
            elif path == FETCH:
                url = body.get("url")
                if not isinstance(url, str) or url not in self.sources:
                    return False
                parsed = urlsplit(url)
                if parsed.scheme != "https" or not parsed.hostname or parsed.username is not None:
                    return False
            self.counts[path] += 1
            return True

    def connect(self, path):
        if self.fixture_port is not None:
            return http.client.HTTPConnection("127.0.0.1", self.fixture_port, timeout=8), path
        route = "/anthropic/v1/messages" if path == MODEL else path
        return http.client.HTTPSConnection("api.deepseek.com", timeout=75), route


class Relay(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        g = self.server.gateway
        model = self.path == MODEL
        header = "x-api-key" if model else "Authorization"
        prefix = "" if model else "Bearer "
        if self.path not in LIMITS or self.headers.get(header) != prefix + g.token:
            return self.send_error(403)
        start = time.monotonic()
        entry = {"path": self.path, "status": "blocked"}
        g.http.append(entry)
        try:
            raw = self.rfile.read(int(self.headers["Content-Length"]))
            if not g.accept(self.path, json.loads(raw)):
                return self.send_error(403, "Request outside job policy")
            entry["status"] = "connecting"
            conn, route = g.connect(self.path)
            try:
                headers = {"Content-Type": "application/json", header: prefix + g.key}
                if model:
                    headers["anthropic-version"] = self.headers.get("anthropic-version", "2023-06-01")
                    if "anthropic-beta" in self.headers:
                        headers["anthropic-beta"] = self.headers["anthropic-beta"]
                conn.request("POST", route, raw, headers)
                response = conn.getresponse()
                entry["status"] = response.status
                data = None
                if self.path == SEARCH and response.status == 200:
                    data = response.read()
                    found = json.loads(data)["results"]
                    with g.lock:
                        g.sources.update(item["url"] for item in found)
                self.send_response(response.status)
                self.send_header("Content-Type", response.getheader("Content-Type", "application/json"))
                self.end_headers()
                if data is not None:
                    self.wfile.write(data)
                else:
                    while chunk := response.read1(65536):
                        self.wfile.write(chunk)
            finally:
                conn.close()
        except (OSError, http.client.HTTPException, ValueError, TypeError, KeyError) as exc:
            entry["error"] = type(exc).__name__
            if not self.wfile.closed and entry["status"] in ("blocked", "connecting"):
                self.send_error(502)
        finally:
            entry["ms"] = round((time.monotonic() - start) * 1000)
            print(f"{self.path} → {entry['status']} ({entry['ms']} ms)", flush=True)
