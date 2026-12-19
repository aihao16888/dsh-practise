"""Compare root-session events, callbacks and outgoing tool results per turn."""
from dataclasses import dataclass, field


def require(ok, message):
    if not ok:
        raise ValueError(message)


def tool_results(body):
    for message in body["messages"]:
        content = message["content"]
        if isinstance(content, list):
            for block in content:
                if block.get("type") == "tool_result":
                    yield block


@dataclass
class Evidence:
    markers: tuple
    requests: list = field(default_factory=list)
    events: list = field(default_factory=list)

    def observe(self, body):
        # Never retain prompts, raw tool output, or credentials here.
        tools = {t["name"] for t in body.get("tools", [])}
        seen = {m for m in self.markers if m in str(body)}
        linked = {(b["tool_use_id"], m) for b in tool_results(body)
                  if not b.get("is_error") for m in seen if m in str(b["content"])}
        self.requests.append((tools, seen, linked))

    def run(self, session, prompt, title):
        print(f"\n{title} | 会话 …{session.id[-6:]}", flush=True)
        self.requests.clear()
        callbacks = []

        def observe_notification(n):
            if n.method == "session.event" and n.payload["sessionId"] == session.id:
                event = n.payload["event"]
                callbacks.append((event["seq"], event["type"]))

        result = session.run(prompt, on_notification=observe_notification)
        self.events = result.events
        events = [(e["seq"], e["type"]) for e in result.events]
        print(f"请求 {len(self.requests)} 次 | 根会话回调 {len(callbacks)} 条 | "
              f"RunResult 事件 {len(events)} 条 | {result.finish_reason}")
        require(result.session_id == session.id and events and events == callbacks,
                "根会话事件与回调的序号或类型不一致")
        require(self.requests and result.finish_reason == "completed" and any(
            e["type"] == "turn/end" and e["data"]["reason"]["kind"] == "completed"
            for e in result.events), "缺少模型请求或正常结束事件，请检查网络、密钥和上游状态")
        return result.final_response.strip()

    def data(self, kind):
        return [e["data"] for e in self.events if e["type"] == kind]

    def verify_read(self, marker):
        calls = {e["callId"]: e["name"] for e in self.data("tool/call")}
        results = {r["message"]["toolCallId"] for r in self.data("tool/result")
                   if not r["message"].get("isError") and marker in str(r["message"]["content"])}
        linked = {cid for _, _, pairs in self.requests[1:] for cid, value in pairs
                  if value == marker and cid in calls and cid in results}
        require(marker not in self.requests[0][1] and linked,
                "没有证据表明本轮工具读取的新编号随结果进入下一次请求")
        print("本轮读取并回填", [(calls[cid], cid) for cid in sorted(linked)])
        return linked
