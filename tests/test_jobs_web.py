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
from jobs.web import ASSETS, local_key, server
from real_loop import serve

QUERY = dict(mode="live", role="AI 应用工程师", target=1)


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
        for path in (*ASSETS, "/excerpts.json", "/config"):
            status, text = self.request(path)
            self.assertEqual(status, 200)
            self.assertNotIn(self.server.key, text)
        self.assertTrue(json.loads(text)["configured"])
        self.assertIn("深圳", self.request("/")[1])
        self.assertIn('name="task"', self.request("/")[1])
        for path in ("/learn/", "/course/s01/README.md", "/../.env", "/jobs/runner.py", "/runs/jobs/trace.json", "/%2e%2e/.env"):
            self.assertEqual(self.request(path)[0], 404)
        self.assertEqual(self.request("/", Host="other.example")[0], 403)

    @patch("jobs.web.compare")
    def test_experiment_is_offline_and_same_origin(self, compare):
        self.server.key = "private-test-key"
        status, raw = self.request("/experiment")
        self.assertEqual(status, 200)
        self.assertNotIn(self.server.key, raw)
        sample = json.loads(raw)
        self.assertEqual(sample["plain"]["detail"], sample["search"]["detail"])
        self.assertEqual(self.request("/experiment", {}, Origin="http://elsewhere")[0], 403)
        self.assertEqual(self.request("/experiment", {"mode": "live"})[0], 400)
        with self.server.busy:
            self.assertEqual(self.request("/experiment", {})[0], 409)
        compare.assert_not_called()
        compare.return_value = sample
        self.assertEqual(json.loads(self.request("/experiment", {})[1]), sample)
        compare.assert_called_once_with()

    @patch("jobs.web.execute")
    def test_validation_and_lock(self, execute):
        for headers in ({"Origin": "https://other.example"}, {"X-Jobs": ""}, {"Host": "foo"}):
            self.assertEqual(self.request("/search", QUERY, **headers)[0], 403)
        for changes in (dict(city="其他城市"), dict(role=" "), dict(target=0), dict(target=6),
                        dict(years=True), dict(mode="demo"), dict(role="x\ny")):
            self.assertEqual(self.request("/search", {**QUERY, **changes})[0], 400)
        for task in ("", "  ", 42, "a" * 801, "hello\x00"):
            self.assertEqual(self.request("/search", dict(mode="live", task=task, target=1))[0], 400)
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
        trace = final["trace"]
        self.assertEqual(trace["steps"], [1, 2, 3, 4, 5])
        self.assertEqual(trace["calls"][1]["terms"], ["校园招聘"])
        self.assertEqual(trace["calls"][1]["request"], 3)
        self.assertEqual(trace["requests"][2]["results"], ["C1", "C2"])
        self.assertEqual(trace["calls"][2]["args"]["queries"], ["深圳 智能体开发工程师"])
        self.assertNotIn("session_id", trace)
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
                instruction = "找大模型应用工程师岗位。\n对比 RAG 和 Agent 开发要求。"
                _, text = self.request("/search", dict(mode="live", task=instruction, target=1))
            self.assertIn("对比 RAG 和 Agent 开发要求", json.dumps(upstream.trace[0], ensure_ascii=False))
            self.assertIn("大模型应用工程师", json.dumps(upstream.trace[0], ensure_ascii=False))
        self.assertIn("最低经验门槛低于 5 年", json.dumps(upstream.trace[0], ensure_ascii=False))
        self.assertNotIn(self.server.key, text)
        final = json.loads(text.splitlines()[-1])
        self.assertEqual(final["trace"]["instruction"], instruction)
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

    @patch("http.client.HTTPSConnection")
    def test_social_stops_after_first_detail(self, external):
        _, text = self.request("/search", dict(mode="social"))
        final = json.loads(text.splitlines()[-1])
        self.assertEqual(final["requests"], 3)
        self.assertEqual(final["trace"]["calls"][1]["terms"], ["社会招聘"])
        self.assertEqual(final["trace"]["calls"][1]["request"], 3)
        self.assertEqual(final["report"]["included"][0]["url"], FIRST)
        external.assert_not_called()

    def test_experience_gate(self):
        for exp, expected in [
            ("1~3年", "included"), ("1-3 年", "included"), ("3–5 年", "included"),
            ("3 年至 5 年", "included"), ("3 年以上", "included"), ("4年以上", "included"),
            ("经验不限", "included"), ("5年以下", "included"),
            ("5 年起", "excluded"), ("5年以上", "excluded"), ("5-10年", "excluded"),
            ("10年及以上", "excluded"), ("本科5年或硕士3年", "pending"),
            ("3 年以上优先", "pending"), ("未说明", "pending"), ("无对应原文", "pending")
        ]:
            with self.subTest(exp=exp):
                job = dict(url=FIRST, city="深圳", quote="社会招聘", title="应用工程师",
                           company="测试", experience=exp, required="Python", preferred="未说明")
                report = dict(included=[job], excluded=[], pending=[], shortfall=0, summary="测试")
                detail = "社会招聘 深圳 " + ("5年以上" if exp == "无对应原文" else exp)
                result = check_report(json.dumps(report), {FIRST: detail}, 1, {FIRST},
                                      city="深圳", under_five=True)
                self.assertEqual(result[expected][0]["url"], FIRST)
                self.assertEqual(result["shortfall"], int(expected != "included"))

    def test_key_precedence(self):
        with patch.dict("os.environ", {"DEEPSEEK_API_KEY": "from-env"}), patch.object(
                Path, "read_text", return_value='OTHER=ignored\nDEEPSEEK_API_KEY="from-file"') as read:
            self.assertEqual(local_key(), "from-env")
            read.assert_not_called()
            self.assertEqual(local_key(), "from-file")
