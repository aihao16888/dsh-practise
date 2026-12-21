"""Local HTTP tests, including the real SDK with controlled upstreams."""
import http.client
import json
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

from jobs.evidence import check_report
from jobs.gateway import MODEL
from jobs.offline import FIRST, SOCIAL, Fixture
from jobs.web import server
from real_loop import serve

QUERY = dict(mode="live", role="AI 应用工程师", years=3, target=1)


class JobsPageTest(unittest.TestCase):
    def setUp(self):
        self.server = server()
        self.addCleanup(self.server.server_close)
        thread = threading.Thread(target=self.server.serve_forever, args=(0.03,), daemon=True)
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(self.server.shutdown)

    def request(self, path, data=None, **headers):
        conn = http.client.HTTPConnection(self.server.host, timeout=40)
        try:
            if data is None:
                conn.request("GET", path, headers=headers)
            else:
                conn.request("POST", path, json.dumps(data), {
                    "Content-Type": "application/json", "X-Jobs": "1",
                    "Origin": "http://" + self.server.host, **headers})
            result = conn.getresponse()
            return result.status, result.read().decode()
        finally:
            conn.close()

    def test_page_and_config(self):
        self.server.key = "private-test-key"
        for path in ("/", "/jobs.css", "/jobs.js", "/config"):
            status, text = self.request(path)
            self.assertEqual(status, 200)
            self.assertNotIn(self.server.key, text)
        self.assertTrue(json.loads(text)["configured"])
        self.assertIn("深圳", self.request("/")[1])
        self.assertEqual(self.request("/../.env")[0], 404)
        self.assertEqual(self.request("/", Host="other.example")[0], 403)

    @patch("jobs.web.execute")
    def test_validation_and_lock(self, execute):
        for headers in ({"Origin": "https://other.example"}, {"X-Jobs": ""}, {"Host": "foo"}):
            self.assertEqual(self.request("/search", QUERY, **headers)[0], 403)
        for changes in (dict(city="其他城市"), dict(role=" "), dict(target=0), dict(target=6),
                        dict(years=True), dict(mode="demo"), dict(role="x\ny")):
            self.assertEqual(self.request("/search", {**QUERY, **changes})[0], 400)
        with self.server.busy:
            self.assertEqual(self.request("/search", QUERY)[0], 409)
        execute.assert_not_called()

    @patch("jobs.web.execute")
    def test_cancel_mac_prompt(self, execute):
        with patch.object(sys, "platform", "darwin"), patch("jobs.web.mac_key", return_value=""):
            _, text = self.request("/search", QUERY)
            self.assertIn("未提供", json.loads(text.splitlines()[-1])["error"])
        execute.assert_not_called()

    @patch("http.client.HTTPSConnection")
    def test_demo_and_progress(self, external):
        status, text = self.request("/search", dict(mode="demo"))
        self.assertEqual(status, 200)
        lines = [json.loads(line) for line in text.splitlines()]
        self.assertEqual([r["tool"] for r in lines if "tool" in r], ["web_search", "web_fetch"] * 2)
        final = lines[-1]
        self.assertEqual(final["requests"], 5)
        self.assertEqual(final["report"]["excluded"][0]["reason"], "校招")
        self.assertEqual(final["report"]["included"][0]["city"], "深圳")
        self.assertFalse(json.loads(Path(final["path"]).read_text())["live"])
        external.assert_not_called()

    def test_search_with_local_upstream(self):
        class Local(Fixture):
            def do_POST(self):
                if self.path == "/anthropic/v1/messages":
                    self.path = MODEL
                super().do_POST()

        self.server.key = "private-test-key"
        with serve(Local) as upstream:
            upstream.trace, upstream.case, upstream.first = [], "jobs", SOCIAL
            def local(host, timeout):
                self.assertEqual(host, "api.deepseek.com")
                return http.client.HTTPConnection("127.0.0.1", upstream.server_port, timeout=timeout)
            with patch("http.client.HTTPSConnection", local):
                _, text = self.request("/search", dict(QUERY, role="大模型应用工程师"))
            self.assertIn("大模型应用工程师", json.dumps(upstream.trace[0], ensure_ascii=False))
        self.assertNotIn(self.server.key, text)
        final = json.loads(text.splitlines()[-1])
        self.assertEqual(final["report"]["included"][0]["url"], FIRST)
        trace = Path(final["path"]).read_text()
        self.assertNotIn(self.server.key, trace)
        self.assertTrue(json.loads(trace)["live"])

    def test_unconfirmed_city_changes_shortfall(self):
        for city, page in [("广州", SOCIAL), ("深圳", "社会招聘，广州")]:
            job = dict(url=FIRST, city=city, quote="社会招聘", title="应用工程师",
                       company="测试", experience="3 年", required="Python", preferred="未说明")
            answer = dict(included=[job], pending=[], excluded=[], summary="测试", shortfall=4)
            result = check_report(json.dumps(answer), {FIRST: page}, 5, {FIRST}, city="深圳")
            self.assertEqual(result["shortfall"], 5)
            self.assertEqual(result["included"], [])
            self.assertEqual(result["pending"][0]["url"], FIRST)
