"""Match root-session events to the first outbound copy of each tool result."""
import hashlib
import json


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def snapshot(body):
    row = {"tools": sorted(t["name"] for t in body.get("tools", [])), "results": {}}
    calls = {}
    for msg in body["messages"]:
        if not isinstance(msg["content"], list):
            continue
        for b in msg["content"]:
            if msg["role"] == "assistant" and b["type"] == "tool_use":
                calls[b["id"]] = (b["name"], b["input"])
            if msg["role"] == "user" and b["type"] == "tool_result":
                cid = b["tool_use_id"]
                row["results"][cid] = {
                    "action": digest(calls.get(cid)), "content": digest(b["content"]),
                    "error": bool(b.get("is_error")),
                }
    return row


def correlate(events, requests):
    calls, pages, sources = {}, {}, set()
    started = {}
    for event in events:
        kind, data = event["type"], event["data"]
        if kind == "tool/call":
            cid = data["callId"]
            if cid in calls:
                raise ValueError("同一会话内重复调用 ID")
            started[cid] = event.get("time")
            args = data["arguments"]
            calls[cid] = dict(id=cid, step=data["step"], tool=data["name"],
                              args=json.loads(args) if isinstance(args, str) else args,
                              call_seq=event["seq"], state="未收到返回")
        elif kind == "tool/result":
            msg = data["message"]
            cid = msg["toolCallId"]
            call = calls.get(cid)
            if not call or "result_seq" in call or data["step"] != call["step"]:
                raise ValueError("孤立、重复或跨步的工具结果")
            if started[cid] is not None and event.get("time") is not None:
                call["event_ms"] = event["time"] - started[cid]
            error = bool(msg.get("isError"))
            expected = dict(action=digest((call["tool"], call["args"])),
                            content=digest(msg["content"]), error=error)
            call.update(result_seq=event["seq"], error=error, state="未观测到回填")
            for n, row in enumerate(requests, 1):
                if cid not in row["results"]:
                    continue
                call["request"] = n
                if n == 1 or row["results"][cid] != expected:
                    call["state"] = "回填不匹配"
                else:
                    call["state"] = "错误已回填" if error else "已回填"
                break
            if call["state"] != "已回填":
                continue
            meta = data.get("meta") or {}
            if call["tool"] == "web_search":
                call["sources"] = [s["url"] for s in meta.get("sources", [])]
                sources.update(call["sources"])
            elif call["tool"] == "web_fetch":
                url = call["args"]["url"]
                if url in sources and meta.get("url") == url:
                    # Exclude the tool wrapper and URL from citable page text.
                    text = "".join(b["text"] for b in msg["content"] if b["type"] == "text")
                    page = text.split("\n\n", 2)
                    if len(page) == 3 and page[-1].strip():
                        pages[url] = page[-1]
                        call["characters"] = len(page[-1])
                        call["terms"] = [term for term in ("社会招聘", "校园招聘", "社招", "校招")
                                         if term in page[-1]]
    if any(set(row["results"]) - calls.keys() for row in requests):
        raise ValueError("出站结果无法对应本会话的工具调用")
    return list(calls.values()), pages


def check_report(answer, pages, target, sources, city=None):
    """Check provenance only. Human review is still needed for eligibility."""
    raw = answer.strip()
    if raw.startswith("```json") and raw.endswith("```"):
        raw = raw[7:-3]
    report = json.loads(raw)
    if not isinstance(report, dict) or not all(isinstance(report.get(k), list)
                                              for k in ("included", "excluded", "pending")):
        raise ValueError("缺少岗位分组")
    seen = set()
    for group in ("included", "excluded", "pending"):
        for job in report[group]:
            if not isinstance(job, dict) or not isinstance(job.get("url"), str):
                raise ValueError("岗位缺少来源")
            url = job["url"]
            if url in seen:
                raise ValueError("重复岗位链接")
            seen.add(url)
            if url not in sources:
                raise ValueError("链接不在本次搜索结果中")
            if group != "included" and not job.get("reason"):
                raise ValueError("未说明排除或待核验原因")
            if group == "pending":
                continue
            quote = job.get("quote")
            if (url not in pages or not isinstance(quote, str) or not 4 <= len(quote.strip()) <= 80
                    or quote.strip() not in pages[url]):
                raise ValueError("来源或原文片段无法与本次读取内容对应")
            if group == "included":
                for key in ("company", "title", "city", "experience", "required", "preferred"):
                    if not job.get(key):
                        raise ValueError("入选岗位缺少字段")
    count = len(report["included"])
    if (count > target or type(report.get("shortfall")) is not int
            or report["shortfall"] != target - count or not report.get("summary")):
        raise ValueError("数量或缺口不一致")
    if city:
        # Never count a city that only appeared in the prompt or the model's answer.
        for job in report["included"][:]:
            if not (isinstance(job["city"], str) and city in job["city"] and city in pages[job["url"]]):
                report["included"].remove(job)
                report["pending"].append({**job, "reason": f"岗位地点或详情原文无法确认在{city}"})
                report["shortfall"] += 1
                report["summary"] = "部分岗位的地点需要复核，暂不汇总共同要求。"
    return report
