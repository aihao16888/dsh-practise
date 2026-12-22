#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -x .venv/bin/python ]]; then
    interpreter=""
    for candidate in python3.12 python3 python3.13 python3.11 python3.10 "$HOME/miniconda3/bin/python" "$HOME/anaconda3/bin/python" /opt/anaconda3/bin/python; do
        if "$candidate" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null; then
            interpreter="$candidate"
            break
        fi
    done
    if [[ -z "$interpreter" ]]; then
        echo "请先安装 Python 3.12，然后重新双击此文件。"
        exit 1
    fi
    echo "首次使用，正在创建本项目的 Python 环境…"
    "$interpreter" -m venv .venv
fi
if ! .venv/bin/python -c 'import deepseek_harness; from importlib.metadata import version; assert version("deepseek-harness-sdk") == "0.3.0rc2"' 2>/dev/null; then
    echo "正在安装项目依赖…"
    .venv/bin/python -m pip install -r requirements.txt
fi
exec .venv/bin/python -m jobs.web
