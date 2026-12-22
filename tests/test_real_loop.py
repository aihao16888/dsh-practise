"""Offline checks for the official-model experiment."""
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from agent_loop import Endpoint
from real_loop import run, serve, summarize, verify


class LoopTest(TestCase):
    def test_sdk_round_trip(self):
        with serve(Endpoint) as mock, patch("http.client.HTTPSConnection") as https:
            mock.trace = []
            passed = run("local-only", mock.server_port)
            https.assert_not_called()
            self.assertTrue(passed)
            self.assertEqual(len(mock.trace), 2)
            self.assertEqual(mock.trace[0]["model"], "deepseek-flash")

    def test_evidence(self):
        marker = "V2-test"
        for fault in ("none", "missing", "wrong-id", "tool-error", "wire-error",
                      "leak", "no-end", "wrong-answer"):
            with self.subTest(fault=fault), patch("builtins.print"):
                events = [
                    dict(type="tool/call", data=dict(callId="a", name="read")),
                    dict(type="tool/result", data=dict(message=dict(
                        toolCallId="a", content=marker, isError=fault == "tool-error"))),
                ]
                if fault != "no-end":
                    events.append(dict(type="turn/end", data=dict(reason=dict(kind="completed"))))
                result = SimpleNamespace(events=events, finish_reason="completed",
                                         final_response="" if fault == "wrong-answer" else marker)
                block = dict(type="tool_result", tool_use_id="b" if fault == "wrong-id" else "a",
                             content=marker, is_error=fault == "wire-error")
                first = dict(messages=[], system=marker if fault == "leak" else "")
                second = dict(messages=[dict(content=[] if fault == "missing" else [block])])
                trace = [summarize(body, marker) for body in (first, second)]
                self.assertEqual(verify(result, trace, marker), fault == "none")
