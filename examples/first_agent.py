"""Run from the Linux checkout with python -m examples.first_agent."""
import json
import re

from deepseek_harness import DeepSeekHarness
from examples.capability_lab import TASK, fixture, overlay


def check(events):
    ids = set()
    for event in events:
        data = event["data"]
        if event["type"] == "tool/call" and data["name"] == "bash":
            if json.loads(data["arguments"])["command"] == "npm run check":
                ids.add(data["callId"])
        if event["type"] == "tool/result":
            msg = data["message"]
            if msg["toolCallId"] in ids:
                text = "\n".join(b["text"] for b in msg["content"] if b["type"] == "text")
                ok = (not msg["isError"] and re.search(r"exit code 0\b", text)
                      and re.search(r"\bREADY-[a-f0-9]{12}\b", text))
                return "通过" if ok else "失败"
    return "未取得自检结果"


def run(read, bash, present=True):
    patch = overlay(read, bash)
    with fixture(patch, present) as (env, config, trace, _):
        with DeepSeekHarness(profile="sdk-minimal", patches=(str(config),), **env) as agent:
            result = agent.run(TASK)
    print([t["name"] for t in trace[0].get("tools", [])], len(trace), check(result.events))


if __name__ == "__main__":
    run(False, False)
    run(True, False)
    run(True, True)
    run(True, True, present=False)
