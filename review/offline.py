"""A scripted model with access only to the requests sent by Harness."""
import json
import secrets

from agent_loop import Endpoint, feedback

from .evidence import tool_results
from .reports import compare


class Reviewer(Endpoint):
    def reply(self, requests):
        body = requests[-1]
        messages = body["messages"]
        # A turn starts with a prompt, later steps have the tool result.
        returned = feedback(body)
        recall = "仅凭会话历史" in str(messages[-1])
        if not returned and not recall:
            block = dict(type="tool_use", id="call_" + secrets.token_hex(6), name="read", input={})
            delta = dict(type="input_json_delta", partial_json='{"file_path":"report.json"}')
            return block, delta, "tool_use"

        snapshots = []
        for item in tool_results(body):
            if item.get("is_error"):
                continue
            for part in item["content"]:
                text = part.get("text", "")
                start = text.find('{"run":')
                if start >= 0:
                    snapshot, _ = json.JSONDecoder().raw_decode(text[start:])
                    snapshots.append(snapshot)
        if recall:
            answer = snapshots[0]["run"] if snapshots else "UNKNOWN"
        elif not snapshots:
            answer = "UNKNOWN"
        elif len(snapshots) == 1:
            answer = snapshots[0]["run"]
        else:
            before, after = snapshots[0], snapshots[-1]
            answer = json.dumps(dict(before=before["run"], after=after["run"], **compare(before, after)))
        return dict(type="text", text=""), dict(type="text_delta", text=answer), "end_turn"
