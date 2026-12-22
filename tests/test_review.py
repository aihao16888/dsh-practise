"""Validate the independent local oracle and the two offline Runtime paths."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from review.__main__ import verify_answer
from review.reports import compare, junit, prepare


class ReportTest(TestCase):
    def test_comparison(self):
        old = {"run": "old", "tests": dict(a="fail", b="pass", c="fail", d="fail", e="fail")}
        new = {"run": "new", "tests": dict(a="pass", b="fail", c="fail", d="skip", f="fail")}
        expected = dict(fixed=["a"], regressed=["b"], persistent=["c"],
                        unverified=["d", "e"], no_baseline=["f"])
        self.assertEqual(compare(old, new), expected)
        answer = dict(before="old", after="new", **expected)
        verify_answer(json.dumps(answer), old, new, expected)
        for changes in [dict(before="wrong"), dict(fixed=["a", "d"]), dict(fixed=["a", "a"])]:
            with self.assertRaises(ValueError):
                verify_answer(json.dumps(answer | changes), old, new, expected)

    def test_duplicate_names(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "invalid.xml"
            path.write_text('<testsuite><testcase name="x"/><testcase name="x"/></testsuite>')
            with self.assertRaises(ValueError):
                junit(path)

    def cli(self, *args):
        result = subprocess.run([sys.executable, "-m", "review", *args],
                                cwd=Path(__file__).resolve().parents[1], capture_output=True,
                                text=True, timeout=120)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue(result.stdout.rstrip().endswith("PASS"))
        return result.stdout

    def test_profiles(self):
        out = self.cli("profiles")
        self.assertIn("unknown tool", out)

    def test_junit_restart(self):
        with TemporaryDirectory() as temp:
            a, b = Path(temp) / "a.xml", Path(temp) / "b.xml"
            a.write_text('<testsuites><testsuite><testcase classname="local" name="x">'
                         '<error>private details</error></testcase><testcase name="y"/>'
                         '</testsuite></testsuites>')
            b.write_text('<testsuite xmlns="urn:demo"><testcase classname="local" name="x"/>'
                         '<testcase name="y"><failure/></testcase>'
                         '<testcase name="z"><skipped/></testcase></testsuite>')
            labels, old, new = prepare([a, b])
            self.assertEqual(labels["T001"], "local.x")
            self.assertNotIn("private", str(old))
            self.assertNotIn("local.x", str(new))
            self.assertEqual(old["tests"], {"T001": "fail", "T002": "pass"})
            self.assertEqual(new["tests"], {"T001": "pass", "T002": "fail", "T003": "skip"})
            out = self.cli("sessions", "--junit", a, b)
            self.assertIn("首次请求携带旧编号 False", out)
            self.assertIn("首次请求携带旧编号 True", out)
            self.assertIn("调用 ID 与旧编号均匹配", out)
