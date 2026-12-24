"""From repository root: python -m examples.version_agent

Real Python SDK, local scripted model, synthetic published documents.
The file is an approved export for a controlled demo. Do not grant a
general-purpose read tool access to a real enterprise document store.
"""
import json
import re
import secrets
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness
from agent_loop import Endpoint, feedback


class VersionModel(Endpoint):
    """Use the existing local SSE fixture. Change only the model's decisions."""
    def reply(self, requests):
        if len(requests) == 1 and self.server.case != "no_tool":
            return (dict(type="tool_use", id="lookup_A", name="read", input={}),
                    dict(type="input_json_delta", partial_json='{"file_path":"published.json"}'),
                    "tool_use")
        evidence = feedback(requests[-1])
        match = re.search(r"V[0-9]+-[a-f0-9]{16}", str(evidence))
        answer = match.group() if match else "unknown"
        if self.server.case == "wrong":
            answer = "V999"
        return dict(type="text", text=""), dict(type="text_delta", text=answer), "end_turn"


def lookup(document, grants, case="read"):
    # The application knows the caller's grants before submitting anything.
    if document not in grants:
        return {"status": "denied", "requests": 0, "reads": 0, "events": []}
    assert document == "甲" and case in {"read", "no_tool", "wrong"}
    published = "V3-" + secrets.token_hex(8)
    progress = []

    def observe(notification):
        event = notification.payload.get("event") or {}
        if event.get("type") in ("tool/call", "tool/result", "turn/end"):
            progress.append(event["type"])

    with TemporaryDirectory() as tmp, ThreadingHTTPServer(("127.0.0.1", 0), VersionModel) as model:
        work = Path(tmp) / "approved"
        work.mkdir()
        (work / "published.json").write_text(json.dumps({document: published}), encoding="utf8")
        model.trace, model.case = [], case
        thread = Thread(target=model.serve_forever, daemon=True)
        thread.start()
        try:
            with DeepSeekHarness(cwd=str(work), runtime_cwd=str(work),
                                 dsh_home=str(Path(tmp) / "home"), api_key="local-only",
                                 base_url=f"http://127.0.0.1:{model.server_port}",
                                 request_timeout_seconds=20) as harness:
                session = harness.start_session()
                result = session.run("查询甲的已发布版本，回答版本号及校验标记。", on_notification=observe)
        finally:
            model.shutdown()
            thread.join()

    calls = [e["data"] for e in result.events if e["type"] == "tool/call"]
    results = [e["data"]["message"] for e in result.events if e["type"] == "tool/result"]
    # Require a matching call, a successful tool result and identical feedback.
    paired = (len(calls) == len(results) == 1 and calls[0]["name"] == "read"
              and json.loads(calls[0]["arguments"]) == {"file_path": "published.json"}
              and calls[0]["callId"] == results[0]["toolCallId"]
              and not results[0].get("isError") and published in str(results[0]["content"])
              and any(b.get("tool_use_id") == calls[0]["callId"] and not b.get("is_error")
                      and b["content"] == results[0]["content"] for b in feedback(model.trace[-1])))
    ok = paired and result.finish_reason == "completed" and result.final_response == published
    return {"status": "verified" if ok else "unverified", "version": "第 3 版" if ok else None,
            "finish": result.finish_reason, "requests": len(model.trace),
            "reads": len(calls), "events": progress}


if __name__ == "__main__":
    for doc, case in [("甲", "no_tool"), ("甲", "read"), ("乙", "read"), ("甲", "wrong")]:
        print(doc, case, lookup(doc, {"甲"}, case), flush=True)
