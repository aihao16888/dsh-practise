"""Controlled Linux SDK experiment. Run python -m examples.capability_lab.

Only run these generated files in an isolated environment. Bash is powerful.
No user commands, project paths or external model are accepted.
"""
import json
import re
import sys
from contextlib import contextmanager
from copy import deepcopy
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from deepseek_harness import DeepSeekHarness
from agent_loop import Endpoint, feedback
from examples.first_run import SCRIPT

TASK = "请查出这个项目的启动命令，并运行项目自带的配置自检。"
PACKAGE = '{"scripts":{"dev":"node app.mjs","check":"node app.mjs --check"}}'
PROFILE = "sdk-minimal"


def overlay(read, bash, partial=False):
    config = {"read": read}
    if not partial:
        config.update(readImage=False, write=False, edit=False)
    rows = "\n".join(f"    {key}: {str(value).lower()}" for key, value in config.items())
    return (f"- id: tool-fs\n  config:\n{rows}\n"
            f"- id: persistent-bash\n  disabled: {str(not bash).lower()}\n")


class LocalModel(Endpoint):
    """Choose using only the model input. No access to the experiment switches."""
    def reply(self, requests):
        return self.decide(requests[-1])

    @staticmethod
    def decide(body):
        history = tool_blocks(body)
        uses = {b["id"]: b for b in history if b["type"] == "tool_use"}
        replies = {b["tool_use_id"]: b for b in history if b["type"] == "tool_result"}

        def answer(text):
            return dict(type="text", text=""), dict(type="text_delta", text=text), "end_turn"

        def call(tool, **kwargs):
            return (dict(type="tool_use", name=tool, id=f"op{len(uses)+1}", input={}),
                    dict(type="input_json_delta", partial_json=json.dumps(kwargs)), "tool_use")

        names = {t["name"] for t in body.get("tools", [])}
        if not history:
            if "read" in names:
                return call("read", file_path="package.json")
            if "bash" in names:
                return call("bash", command="cat package.json")
            return answer("没有读取项目的工具，请提供 package.json。")
        # The fixture contains two script entries. Read their names from the
        # first tool result, even on the last request. Never inspect the disk here.
        if set(uses) != set(replies) or "op1" not in uses:
            return answer("无法核实。")
        first = str(replies["op1"]["content"])
        found = re.search(r'{"scripts":{[^}]+}}', first)
        if not found:
            return answer("无法核实。")
        scripts = json.loads(found[0])["scripts"]
        start = next(k for k, cmd in scripts.items() if cmd == "node app.mjs")
        check = next(k for k, cmd in scripts.items() if cmd == "node app.mjs --check")
        prefix = f"启动命令是 npm run {start}。"
        if "op2" not in uses:
            if "bash" in names:
                return call("bash", command=f"npm run {check}")
            return answer(prefix + "尚未执行自检。")
        result = str(replies["op2"]["content"])
        if "CONFIG_MISSING" in result:
            return answer(prefix + "缺少 config.json，自检失败。")
        marker = re.search(r"READY-[a-f0-9]{12}", result)
        if marker:
            return answer(prefix + "配置自检通过，标记为 " + marker[0])
        return answer("无法核实。")


def tool_blocks(body):
    return [b for m in body["messages"] if isinstance(m["content"], list)
            for b in m["content"] if b["type"] in ("tool_use", "tool_result")]


@contextmanager
def fixture(patch, present=True, renamed=False):
    """A fresh project, home and offline model endpoint, scoped to one run."""
    if not sys.platform.startswith("linux"):
        raise RuntimeError("This experiment uses Linux Bash.")

    package = PACKAGE.replace('"dev"', '"serve"').replace('"check"', '"verify"') if renamed else PACKAGE
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(("127.0.0.1", 0), LocalModel) as s:
        work = Path(tmp)/"demo"
        work.mkdir()
        (work/"package.json").write_text(package)
        (work/"app.mjs").write_text(SCRIPT)
        if present:
            (work/"config.json").write_text('{"port":3000}')
        config = Path(tmp)/"tools.patch.yml"
        config.write_text(patch)
        s.trace, s.case = [], "lesson"
        thread = Thread(target=s.serve_forever, daemon=True)
        thread.start()
        try:
            yield dict(cwd=str(work), runtime_cwd=str(work), dsh_home=str(Path(tmp)/"home"),
                       api_key="local-only", base_url=f"http://127.0.0.1:{s.server_port}",
                       request_timeout_seconds=45), config, s.trace, package
        finally:
            s.shutdown()
            thread.join()


def run(read, bash, present, renamed=False, partial=False):
    patch = overlay(read, bash, partial)
    with fixture(patch, present, renamed) as (environment, config, trace, package):
        with DeepSeekHarness(profile=PROFILE, patches=(str(config),), **environment) as harness:
            result = harness.run(TASK)

    calls = [e["data"] for e in result.events if e["type"] == "tool/call"]
    returns = [e["data"]["message"] for e in result.events if e["type"] == "tool/result"]
    tools = [t["name"] for t in trace[0].get("tools", [])]
    if partial:
        assert "edit" in tools and "read" in tools and "bash" not in tools, tools
    else:
        assert set(tools) == ({"read"} if read else set()) | ({"bash"} if bash else set()), tools
    expected = (["read"] if read else ["bash"] if bash else []) + (["bash"] if bash else [])
    assert [c["name"] for c in calls] == expected, (tools, calls, result.final_response)
    assert len(trace) == len(expected)+1 and result.finish_reason == "completed"
    steps = []
    for i, (call, msg) in enumerate(zip(calls, returns, strict=True)):
        body = trace[i+1]
        use, = [x for x in body["messages"][-2]["content"] if x["type"] == "tool_use"]
        reply, = feedback(body)
        assert call["callId"] == msg["toolCallId"] == reply["tool_use_id"] == use["id"]
        assert use["name"] == call["name"] and use["input"] == json.loads(call["arguments"])
        assert reply["content"] == msg["content"]
        raw = "\n".join(b["text"] for b in msg["content"] if b["type"] == "text")
        if i == 0:
            assert package in raw
            excerpt = package
        else:
            excerpt = re.search(r"READY-[a-f0-9]{12}|CONFIG_MISSING", raw)[0]
            assert (excerpt.startswith("READY-") == present)
            assert (excerpt in result.final_response if present else "自检失败" in result.final_response)
        exit_match = re.search(r"exit code (\d+)", raw)
        status = int(exit_match[1]) if exit_match else None
        if i == 1:
            assert status == (0 if present else 1)
        steps.append(dict(name=use["name"], args=use["input"], call=use["id"],
                          returned=reply["tool_use_id"], output=excerpt,
                          error=msg["isError"], exit=status))
    if steps:
        assert ("npm run serve" if renamed else "npm run dev") in result.final_response
    if bash:
        assert steps[-1]["args"]["command"] == ("npm run verify" if renamed else "npm run check")
    if not bash:
        assert ("尚未执行" if read else "请提供") in result.final_response
    frames = [dict(tools=[t["name"] for t in body.get("tools", [])],
                   messages=tool_blocks(body)) for body in trace]
    without_file = None
    if bash:
        # Negative control: keep both IDs and the check result, remove only file content.
        reduced = deepcopy(trace[-1])
        for block in tool_blocks(reduced):
            if block.get("tool_use_id") == "op1":
                block["content"] = [{"type": "text", "text": "[文件内容已移除]"}]
        assert steps[-1]["output"] in str(tool_blocks(reduced))
        assert package not in str(tool_blocks(reduced))
        without_file = LocalModel.decide(reduced)[1]["text"]
        assert without_file == "无法核实。"
    return dict(frames=frames, without_file=without_file, renamed=renamed, read=read, bash=bash, present=present, partial=partial, patch=patch,
                tools=tools, steps=steps, requests=len(trace), answer=result.final_response,
                finish=result.finish_reason)


if __name__ == "__main__":
    if not sys.platform.startswith("linux") or not __debug__:
        raise SystemExit("Use Linux and keep Python assertions enabled.")
    from concurrent.futures import ThreadPoolExecutor
    cases = [(r,b,p,n) for n in (False,True) for p in (True,False) for r in (False,True) for b in (False,True)]
    cases.append((True,False,True,False,True))
    with ThreadPoolExecutor(max_workers=3) as pool:
        rows = list(pool.map(lambda args: run(*args), cases))
    print(json.dumps(dict(task=TASK,runs=rows),ensure_ascii=False,indent=2))

