"""No external requests. Real SDK, runtime, tool execution and serialization."""
import http.client
import json
import unittest
from unittest.mock import patch

from jobs.evidence import check_report, correlate, snapshot
from jobs.gateway import FETCH, MODEL, SEARCH, Gateway
from jobs.offline import CAMPUS, FIRST, SECOND, SOCIAL, Fixture
from jobs.runner import run
from real_loop import serve


class JobsTest(unittest.TestCase):
    def test_two_paths(self):
        with patch("http.client.HTTPSConnection") as external, serve(Fixture) as server:
            for first, final, steps in ((SOCIAL, FIRST, 3), (CAMPUS, SECOND, 5)):
                with self.subTest(first=first):
                    server.trace, server.case, server.first = [], "jobs", first
                    record = {}
                    run(Gateway("fixture", "deepseek-flash", server.server_port), "深圳", 3, 1, record)
                    self.assertEqual(record["steps"], list(range(1, steps + 1)))
                    self.assertEqual(len(record["requests"]), steps)
                    self.assertEqual(record["report"]["included"][0]["url"], final)
                    self.assertEqual(record["calls"][1]["terms"], [first[:4]])
                    self.assertEqual([c["request"] for c in record["calls"]], list(range(2, steps + 1)))
                    self.assertEqual(record["calls"][1]["request"], 3)
                    self.assertEqual(record["requests"][0]["results"], {})
                    self.assertTrue(all(c["state"] == "已回填" for c in record["calls"]))
                    self.assertNotIn("fixture", json.dumps(record))
            external.assert_not_called()

    def test_live_routes_without_external_network(self):
        seen = []
        class Intercept(Fixture):
            def do_POST(self):
                seen.append((self.path, self.headers.get("x-api-key"), self.headers.get("Authorization")))
                if self.path == "/anthropic/v1/messages":
                    self.path = MODEL
                super().do_POST()

        with serve(Intercept) as server:
            server.trace, server.case, server.first = [], "jobs", SOCIAL
            def local(host, timeout):
                self.assertEqual(host, "api.deepseek.com")
                return http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=timeout)
            with patch("http.client.HTTPSConnection", local):
                record = {}
                run(Gateway("unit-secret", "deepseek-flash"), "深圳", 3, 1, record)
            main = ("/anthropic/v1/messages", "unit-secret", None)
            self.assertEqual(seen, [main, (SEARCH, None, "Bearer unit-secret"), main,
                                    (FETCH, None, "Bearer unit-secret"), main])
            self.assertNotIn("unit-secret", json.dumps(record))

    def test_relay_restrictions(self):
        g = Gateway("local", "deepseek-flash")
        self.assertFalse(g.accept(FETCH, {"url": FIRST}))
        g.sources.update([FIRST, "file:///tmp/file"])
        self.assertFalse(g.accept(FETCH, {"url": "file:///tmp/file"}))
        self.assertTrue(g.accept(FETCH, {"url": FIRST}))
        for _ in range(3):
            self.assertTrue(g.accept(SEARCH, {}))
        self.assertFalse(g.accept(SEARCH, {}))
        self.assertFalse(g.accept(FETCH, {"url": FIRST}))
        g = Gateway("local", "deepseek-flash")
        self.assertFalse(g.accept(MODEL, dict(model="deepseek-flash", messages=[],
                                             tools=[dict(name="bash")])))

    def test_tool_error_summary(self):
        from jobs.web import replay
        call = dict(type="tool/call", seq=1, data=dict(callId="x", step=1,
                    name="web_fetch", arguments={"url": "https://example.org"}))
        for text, kind in (("HTTP 403", "denied"), ("status: 429", "limited"),
                           ("request timed out", "timeout"), ("job=403", "unknown")):
            msg = dict(toolCallId="x", content=[dict(type="text", text=text + " private")], isError=True)
            result = dict(type="tool/result", seq=2, data=dict(step=1, message=msg))
            calls, pages = correlate([call, result], [])
            projected = replay(dict(calls=calls))["calls"][0]
            self.assertTrue(projected["error"])
            self.assertEqual(projected["error_kind"], kind)
            self.assertNotIn("private", json.dumps(calls))
            self.assertFalse(pages)

    def test_corrupted_result_does_not_pass(self):
        args = dict(queries=["工程师"])
        call = dict(type="tool/call", seq=1, data=dict(callId="x", step=1,
                    name="web_search", arguments=json.dumps(args)))
        msg = dict(toolCallId="x", content="result", isError=False)
        result = dict(type="tool/result", seq=2, data=dict(step=1, message=msg))
        for field, value in (("content", "changed"), ("tool_use_id", "y"), ("is_error", True)):
            block = dict(type="tool_result", tool_use_id="x", content="result")
            block[field] = value
            use = dict(type="tool_use", id="x", name="web_search", input=args)
            row = snapshot(dict(messages=[dict(role="assistant", content=[use]),
                                          dict(role="user", content=[block])]))
            if field == "tool_use_id":
                with self.assertRaises(ValueError):
                    correlate([call, result], [dict(results={}), row])
                continue
            calls, _ = correlate([call, result], [dict(results={}), row])
            self.assertNotEqual(calls[0]["state"], "已回填")
        with self.assertRaises(ValueError):
            correlate([result], [])

    def test_report_provenance(self):
        row = dict(url=FIRST, quote=CAMPUS, reason="校招")
        valid = dict(included=[], excluded=[row], pending=[], shortfall=1, summary="不足")
        def check(**changes):
            return check_report(json.dumps({**valid, **changes}), {FIRST: CAMPUS}, 1, {FIRST})
        self.assertEqual(check(), valid)
        for change in (dict(shortfall=0), dict(excluded=[row, row]),
                       dict(excluded=[dict(row, quote=SOCIAL)]),
                       dict(pending=[dict(row, url=SECOND)])):
            with self.assertRaises(ValueError):
                check(**change)
