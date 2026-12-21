"""Local external services for the SDK integration check. No real job listings."""
import json

from agent_loop import Endpoint, feedback
from jobs.gateway import MODEL, SEARCH

FIRST = "https://example.org/jobs/1"
SECOND = "https://example.org/jobs/2"
SOCIAL = "社会招聘，上海，3 年以上经验"
CAMPUS = "校园招聘，上海，3 年以上经验"


class Fixture(Endpoint):
    def do_POST(self):
        if self.path == MODEL:
            return super().do_POST()
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path == SEARCH:
            url = SECOND if "智能体" in data["query"] else FIRST
            payload = {"results": [dict(url=url, title="AI 应用开发工程师",
                                        summary="上海，点击查看要求", snippet="招聘", date=None)]}
        else:
            line = self.server.first if data["url"] == FIRST else SOCIAL
            payload = {"content": f"示例科技 AI 应用开发工程师\n{line}\n要求 Python"}
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(payload).encode())

    def reply(self, requests):
        # Identical policy in both runs. Only inspect the returned message.
        def action(cid, name, **args):
            return (dict(type="tool_use", id=cid, name=name, input={}),
                    dict(type="input_json_delta", partial_json=json.dumps(args)), "tool_use")

        current = requests[-1]
        blocks = feedback(current)
        if not blocks and len(current["messages"]) == 1:
            return action("C1", "web_search", queries=["上海 AI 应用开发工程师"])
        answer = "缺少对应的工具结果"
        if len(blocks) == 1 and not blocks[0].get("is_error"):
            cid, body = blocks[0]["tool_use_id"], str(blocks[0]["content"])
            if cid == "C1" and FIRST in body:
                return action("C2", "web_fetch", url=FIRST)
            if cid == "C2" and CAMPUS in body:
                return action("C3", "web_search", queries=["上海 智能体开发工程师"])
            if cid == "C3" and SECOND in body:
                return action("C4", "web_fetch", url=SECOND)
            if cid in ("C2", "C4") and SOCIAL in body:
                job = dict(company="示例科技", title="AI 应用开发工程师", city="上海",
                           experience="3 年以上", required="Python", preferred="未说明",
                           url=FIRST if cid == "C2" else SECOND, quote=SOCIAL)
                excluded = [] if cid == "C2" else [dict(url=FIRST, quote=CAMPUS, reason="校招")]
                answer = json.dumps(dict(included=[job], excluded=excluded, pending=[],
                                         shortfall=0, summary="要求 Python"), ensure_ascii=False)
        return dict(type="text", text=""), dict(type="text_delta", text=answer), "end_turn"
