"""Local JUnit comparison. Only opaque aliases and states enter the workspace."""
import json
from pathlib import Path
import secrets
from xml.etree import ElementTree

SAMPLES = (
    {"parser.test_empty": "fail", "export.test_csv": "pass",
     "auth.test_expired": "fail", "search.test_page": "fail"},
    {"parser.test_empty": "pass", "export.test_csv": "fail",
     "auth.test_expired": "fail", "search.test_page": "skip"},
)


def junit(path):
    """Accept small, trusted JUnit reports without reading failure messages into prompts."""
    if Path(path).stat().st_size > 5_000_000:
        raise ValueError("报告超过 5 MB，请先选取单个测试模块")
    root = ElementTree.parse(path).getroot()
    for node in root.iter():
        node.tag = node.tag.split("}")[-1]
    tests = {}
    for case in root.iter("testcase"):
        name = case.get("name", "").strip()
        label = ".".join(filter(None, (case.get("classname"), name)))
        if not name or label in tests:
            raise ValueError("用例名称缺失或重复，不能可靠配对")
        if case.find("failure") is not None or case.find("error") is not None:
            tests[label] = "fail"
        elif case.find("skipped") is not None:
            tests[label] = "skip"
        else:
            tests[label] = "pass"
    if not tests:
        raise ValueError("未找到 testcase")
    return tests


def prepare(paths):
    before, after = (junit(p) for p in paths) if paths else SAMPLES
    names = sorted(before.keys() | after.keys())
    if len(names) > 100:
        raise ValueError("本实验最多比较 100 个用例，请选取单个模块")
    labels = {f"T{i:03}": name for i, name in enumerate(names, 1)}

    def snapshot(tests):
        return {"run": "run-" + secrets.token_hex(8),
                "tests": {key: tests[name] for key, name in labels.items() if name in tests}}
    return labels, snapshot(before), snapshot(after)


def compare(before, after):
    """Missing or skipped does not establish a fix. A new test has no pass baseline."""
    old, new = before["tests"], after["tests"]
    return {
        "fixed": sorted(k for k in old if old[k] == "fail" and new.get(k) == "pass"),
        "regressed": sorted(k for k in new if new[k] == "fail" and old.get(k) == "pass"),
        "persistent": sorted(k for k in new if new[k] == "fail" and old.get(k) == "fail"),
        "unverified": sorted(k for k in old if old[k] == "fail" and new.get(k) in (None, "skip")),
        "no_baseline": sorted(k for k in new if new[k] == "fail" and old.get(k) in (None, "skip")),
    }


def display(labels, changes):
    print("\n本地复核结果（按测试用例名称配对）")
    for field, title in [("fixed", "失败转通过"), ("regressed", "通过转失败"),
                         ("persistent", "持续失败"), ("unverified", "未复验"),
                         ("no_baseline", "失败但无有效基线")]:
        print(title, ", ".join(f"{k} {json.dumps(labels[k], ensure_ascii=False)}"
                              for k in changes[field]) or "无")
