"""Integration tests with a scripted model and the real Harness runtime."""
import unittest

from examples.version_agent import lookup


class VersionAgentTests(unittest.TestCase):
    def test_restricted_document(self):
        result = lookup("乙", {"甲"})
        self.assertEqual((result["status"], result["requests"], result["reads"]), ("denied", 0, 0))

    def test_completed_does_not_prove_correctness(self):
        for case, requests, reads, status in (
            ("no_tool", 1, 0, "unverified"),
            ("read", 2, 1, "verified"),
            ("wrong", 2, 1, "unverified"),
        ):
            with self.subTest(case=case):
                result = lookup("甲", {"甲"}, case)
                self.assertEqual(result["finish"], "completed")
                self.assertEqual((result["requests"], result["reads"]), (requests, reads))
                self.assertEqual(result["status"], status)
                self.assertEqual(result["version"], "第 3 版" if case == "read" else None)
