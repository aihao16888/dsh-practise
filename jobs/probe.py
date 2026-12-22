"""Launch the official npm CLI under SDK control when the matching observer is installed."""
import hashlib
import json
import shutil
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "runtime"
PACKAGES = ROOT / "node_modules" / "@deepseek-ai"
CLI = PACKAGES / "dsh" / "lib" / "bin.js"
RELEASE = "0.3.0-rc.2"


def installed():
    return CLI.is_file() and bool(shutil.which("node"))


def check_release():
    manifest = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    for name, expected in manifest.items():
        package, filename = name.split("/")
        directory = PACKAGES / ("dsh-" + package)
        version = json.loads((directory / "package.json").read_text(encoding="utf-8"))["version"]
        actual = hashlib.sha256((directory / "src" / (filename + ".ts")).read_bytes()).hexdigest()
        if actual != expected or version != RELEASE:
            raise ValueError("运行时源码版本不符，请重新安装 runtime 依赖。")
    if json.loads((CLI.parents[1] / "package.json").read_text())["version"] != RELEASE:
        raise ValueError("运行时入口版本不符，请重新安装 runtime 依赖。")


@contextmanager
def observe_runtime(tmp, record):
    if not installed():
        yield {}
        return
    check_release()
    path = Path(tmp) / "events.jsonl"
    record["runtime"] = RELEASE
    record["engine"] = "npm"
    try:
        yield {"dsh_bin": str(CLI), "env": {
            "NODE_OPTIONS": "--import=" + (ROOT / "probe.mjs").as_uri(),
            "DSH_LAB_TRACE": str(path),
        }}
    finally:
        if path.exists():
            rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
            if rows:
                record["internal"] = rows
