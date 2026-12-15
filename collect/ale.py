"""Regenerate UC Berkeley RDI's reviewed ALE 1.1 slice (Python 3.10+)."""
import argparse
import json
from pathlib import Path
from urllib.request import urlopen

URL = "https://agents-last-exam.org/api/demo/leaderboard/v1.1"
MODELS = {
    "gpt-6.2-sol": ("OpenAI", "GPT-6.2 Sol"),
    "gpt-6.1-terra": ("OpenAI", "GPT-6.1 Terra"),
    "kimi-3.1-pro": ("Moonshot AI", "Kimi K3.1 Pro"),
    "claude-opus-5-5": ("Anthropic", "Claude Opus 5.5"),
    "Hy4": ("Tencent", "Tencent Hy4"),
    "muse-wonder-1.0": ("Meta", "Muse Wonder 1.0"),
    "deepseek-deepseek-v4-1-flash-1017": ("DeepSeek", "DeepSeek V4.1 Flash 1017"),
    "minimax-m3-1-flash": ("MiniMax", "MiniMax M3.1 Flash"),
    "glm-5.3": ("Z.AI", "GLM 5.3"),
}


def extract(data):
    if data["costRatesAsOf"] != "2026-11-17" or not data["resultsUpdatedAt"].startswith("2026-11-18"):
        raise ValueError("Review changed rates and results first")
    for r in data["rows"]:
        mid = r["model"]
        if mid not in MODELS or r["split"] != "v1.1":
            continue
        vendor, model = MODELS[mid]
        effort = r["harnessVariant"].removeprefix("reasoning-")
        if vendor == "OpenAI" and effort not in {"low", "medium", "high", "xhigh", "max"}:
            continue
        tool = r["harness"]
        if vendor != "OpenAI":
            model += " / ALE " + tool
        if not (r["runs"] == r["tasks"] == r["splitTasks"] == 122 and r["totalCostUsd"] > 0):
            raise ValueError("Incomplete task set or cost")
        score = 100*r["avgScore"]
        yield dict(id=model+" · "+effort, model=model, vendor=vendor, modelId=mid,
                   effort=effort, region="美国" if vendor in ("OpenAI","Anthropic","Meta") else "中国",
                   org="Berkeley RDI", bench="ALE 1.1", domain="agent", n=122, repeats=1,
                   raw=score, max=100, score=score, success=r["passes"],
                   totalUsd=r["totalCostUsd"], usd=r["totalCostUsd"]/122,
                   minutes=r["totalDurationS"]/7320, estimated=True, tool=tool,
                   date="2026-12-15", url="https://agents-last-exam.org/leaderboard",
                   version="v1.1 · "+data["benchmarkReference"]["commit"][:7],
                   notes="122 题平均部分得分，成功只计满分。按用量和 11 月 17 日费率折算，工具费未计，用量缺失会低估。执行时间不含环境准备与评分。")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path)
    local = parser.parse_args().input
    payload = local.read_bytes() if local else urlopen(URL, timeout=40).read()
    result = list(extract(json.loads(payload)))
    if len(result) != len({r["id"] for r in result}) or len(result) != 19:
        raise ValueError("Review changed configuration list first")
    output = Path(__file__).resolve().parents[1] / "data" / "ale.json"
    output.write_bytes((json.dumps(result, ensure_ascii=False, indent=2)+"\n").encode())
