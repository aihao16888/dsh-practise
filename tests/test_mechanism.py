"""Verify the experiment without credentials, including replay and a corrupted stream."""
import json
import unittest
from copy import deepcopy
from unittest.mock import patch

from jobs.experiment import check_internal, compare
from jobs.probe import ROOT, installed


class MechanismTest(unittest.TestCase):
    def assert_paths(self, data, observer):
        stop, go = data["plain"], data["search"]
        self.assertEqual(stop["detail"], go["detail"])
        self.assertEqual(stop["words"], go["words"])
        for trace, steps in ((stop, 3), (go, 5)):
            self.assertEqual(len(trace["requests"]), steps)
            self.assertEqual(trace["finish"], "completed")
            self.assertEqual(trace["replies"][2]["text"], True)
            self.assertEqual(trace["calls"][1]["terms"], ["校园招聘"])
            self.assertEqual(trace["calls"][1]["request"], 3)
            self.assertEqual(bool(trace["internal"]), observer)
            check_internal(trace)
            self.assertNotIn("local-only", json.dumps(trace))
            if observer:
                self.assertEqual(trace["internal"][-1]["end"], "completed")
                self.assertEqual(sum(e["kind"] == "http" for e in trace["internal"]), steps - 1)
        self.assertIsNone(stop["report"])
        self.assertEqual(stop["replies"][2]["ids"], [])
        self.assertEqual(go["replies"][2]["ids"], ["C3"])
        self.assertEqual(go["calls"][2]["request"], 4)
        self.assertEqual(len(go["report"]["included"]), 1)

    def test_rerun(self):
        with patch("http.client.HTTPSConnection") as external:
            self.assert_paths(compare(), installed())
            external.assert_not_called()

    def test_sample_and_corruption(self):
        sample = json.loads((ROOT / "sample.json").read_text(encoding="utf-8"))
        self.assert_paths(sample, True)
        for kind, field, value in (("append", "callSeq", -1), ("provider", "provider", "other"),
                                   ("decision", "ids", []), ("assemble", "results", ["wrong"]),
                                   ("loop", "pending", 1), ("register", "tool", "wrong")):
            trace = deepcopy(sample["search"])
            next(e for e in trace["internal"] if e["kind"] == kind)[field] = value
            with self.assertRaises(ValueError):
                check_internal(trace)
