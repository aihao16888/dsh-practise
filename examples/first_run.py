"""Run from the repository root with python -m examples.first_run
Linux, npm, Node.js and deepseek-harness-sdk==0.3.0rc2. No external model.
"""
import json
import hashlib
import re
import secrets
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness
from agent_loop import Endpoint, feedback

PROMPT = "旧说明说用 npm start。请找出这个项目的启动命令，并做一次启动自检。"
CASES = ("say", "inspect", "verify")
SCRIPT = """import {randomBytes} from 'node:crypto';
import {readFileSync, existsSync} from 'node:fs';
if (!existsSync('config.json')) {
  console.error('CONFIG_MISSING');
  process.exit(1);
}
const {port} = JSON.parse(readFileSync('config.json','utf8'));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('INVALID_PORT');
  process.exit(1);
}
if (process.argv.includes('--check')) {
  console.log('READY-' + randomBytes(6).toString('hex'));
} else {
  console.log('demo port ' + port);
}
"""


class Model(Endpoint):
    """Only decide the next response. No filesystem access or direct execution."""
    def reply(self, requests):
        def answer(text):
            return dict(type="text", text=""), dict(type="text_delta", text=text), "end_turn"

        def call(name, **args):
            schema = next(t["input_schema"] for t in requests[-1]["tools"] if t["name"] == name)
            if name == "bash" and "description" in schema.get("required", []) and self.server.case != "bad":
                args["description"] = "Check the local demo launch script"
            return (dict(type="tool_use", name=name, id=f"op{len(requests)}", input={}),
                    dict(type="input_json_delta", partial_json=json.dumps(args)), "tool_use")

        if self.server.case == "say":
            return answer("npm start")
        if len(requests) == 1:
            return call("bash", command="npm start")
        received = str(feedback(requests[-1]))
        if len(requests) == 2 and "Missing script" in received:
            if any(t["name"] == "read" for t in requests[-1]["tools"]):
                return call("read", file_path="package.json")
            return call("bash", command="cat package.json")
        if len(requests) == 3 and "node app.mjs" in received and "dev" in received:
            if self.server.case == "inspect":
                return answer("npm run dev")
            if '"check":"node app.mjs --check"' in received:
                return call("bash", command="npm run check")
        if "CONFIG_MISSING" in received:
            return answer("缺少 config.json，无法通过自检")
        marker = re.search(r"READY-[a-f0-9]{12}", received)
        return answer("npm run dev " + marker[0] if marker else "unresolved")


def run(work, profile, case):
    with TemporaryDirectory() as home, ThreadingHTTPServer(("127.0.0.1", 0), Model) as server:
        server.trace, server.case = [], case
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with DeepSeekHarness(profile=profile, cwd=str(work), runtime_cwd=str(work),
                                 dsh_home=home, api_key="local-only", request_timeout_seconds=30,
                                 base_url=f"http://127.0.0.1:{server.server_port}") as h:
                result = h.run(PROMPT)
        finally:
            server.shutdown()
            thread.join()
    calls = [e["data"] for e in result.events if e["type"] == "tool/call"]
    outputs = [e["data"]["message"] for e in result.events if e["type"] == "tool/result"]
    actions = []
    for i, (call, msg) in enumerate(zip(calls, outputs, strict=True)):
        body = server.trace[i+1]
        reply, = feedback(body)
        request, = [b for b in body["messages"][-2]["content"] if b["type"] == "tool_use"]
        assert request["id"] == call["callId"] and request["name"] == call["name"]
        assert request["input"] == json.loads(call["arguments"])
        assert reply["tool_use_id"] == call["callId"] == msg["toolCallId"]
        assert reply["content"] == msg["content"]
        text = "\n".join(b["text"] for b in msg["content"] if b["type"] == "text")
        args = json.loads(call["arguments"])
        excerpt = next((s.strip() for s in text.splitlines()
                        if any(k in s for k in ("Missing script", "node app.mjs\"", "CONFIG_MISSING", "READY-", "invalid arguments", "Error: "))), "")
        code = re.search(r"exit code (\d+)", text)
        assert excerpt, text[:200]
        digest = hashlib.sha256(json.dumps(reply["content"], sort_keys=True).encode()).hexdigest()
        actions.append(dict(call=request["id"], feedback=reply["tool_use_id"],
                            requestNumber=i+2, contentHash=digest, tool=call["name"], argument=args.get("command",args.get("file_path")),
                            error=msg.get("isError"), output=excerpt, exit=int(code[1]) if code else None))
        print(actions[-1], flush=True)
    names = {t["name"]:t["input_schema"].get("required",[]) for t in server.trace[0]["tools"]
             if t["name"] in ("bash","read")}
    record = dict(profile=profile,case=case,schemas=names,requests=len(server.trace),actions=actions,
                  finish=result.finish_reason,answer=result.final_response)
    expected = {"say": 0, "bad": 1, "inspect": 2, "verify": 3, "missing": 3}[case]
    assert len(actions) == expected and record["requests"] == expected+1, record
    assert result.finish_reason == "completed" and ("read" in names) == (profile == "sdk")
    if case == "bad":
        assert actions[0]["error"] and "description" in actions[0]["output"]
        assert result.final_response == "unresolved"
    elif case == "say":
        assert result.final_response == "npm start"
    else:
        assert actions[0]["argument"] == "npm start" and "Missing script" in actions[0]["output"]
        assert not actions[0]["error"]
        assert actions[1]["tool"] == ("read" if profile == "sdk" else "bash")
        assert '"check":"node app.mjs --check"' in actions[1]["output"]
        if case == "inspect":
            assert result.final_response == "npm run dev"
        else:
            assert actions[2]["argument"] == "npm run check"
            if case == "missing":
                assert "CONFIG_MISSING" in actions[2]["output"]
                assert result.final_response == "缺少 config.json，无法通过自检"
            else:
                assert re.fullmatch(r"READY-[a-f0-9]{12}", actions[2]["output"])
                assert result.final_response == "npm run dev " + actions[2]["output"]
    print(record, flush=True)
    return record


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        (work/"package.json").write_text('{"scripts":{"dev":"node app.mjs","check":"node app.mjs --check"}}')
        (work/"app.mjs").write_text(SCRIPT)
        (work/"config.json").write_text('{"port":3000}')
        runs = []
        for profile in ("sdk-minimal", "sdk"):
            for case in CASES[::-1] + (("bad",) if profile == "sdk" else ()):
                runs.append(run(work, profile, case))
        (work/"config.json").unlink()
        runs.append(run(work, "sdk-minimal", "missing"))
        print(json.dumps(runs, ensure_ascii=False))

