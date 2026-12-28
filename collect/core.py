"""Recompute the reviewed snapshot from publisher files, never storing responses."""
import argparse
import csv
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen
from statistics import mean

DATA = Path(__file__).resolve().parents[1] / "data"
RADAR = "https://codexradar.com/data/codex-four-task-results.json"
VB = "https://vulcanbench.com/"
BOARD = VB + "assets/data/swe-v4-board.csv"
REPORT = VB + "benchmarks/swe-v4-gpt62-sol-v331.html"
GPT = {s.lower().replace(" ", "-"): s for s in
       ["GPT-6.3 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna"]}
LEVELS = {"low", "medium", "high", "xhigh", "max", "ultra"}
ALTERNATE = {"Fable 5.2", "Muse Wonder Full", "Grok 4.7", "DeepSeek V4.1 Flash"}


INPUTS = (
    "2642b83d3e1cb96ea7cb9c38e485c899e25d0b4b45f0dbe8913d838f45b157dc",
    "94d9c9b0929b8c30d48722a921badd9e2d90856d608abec5992c4349f3695611",
)


def radar(source):
    assert source["protocol"] == "codex-four-weighted-150-v2"
    assert source["round_id"] == "codex-four-repeat-oauth-20261226"
    assert source["publication_status"] == "complete" and source["all_graded"]
    assert source["judge"]["model"] == "gpt-6.3-astra" and source["judge"]["effort"] == "max"
    assert source["task_weights"] == dict(combined=60, pompeii=45, pelican=22.5, candy=22.5)
    for r in source["rows"]:
        mid, effort = r["model"], r["effort"]
        if mid not in GPT or effort not in LEVELS:
            continue
        model = GPT[mid]
        tasks = [r[k] for k in source["task_weights"]]
        raw = (r["combined"]["score"] * .6 + r["pompeii"]["score100"] * .45
               + r["pelican"]["score"] * .225 + r["candy"]["correct"] * 22.5)
        assert all(t["cost_usd"] > 0 and t["model_elapsed_seconds"] > 0 for t in tasks)
        yield dict(id=model+" · "+effort, model=model, modelId=mid, vendor="OpenAI",
                   region="美国", effort=effort, org="Codex Radar", bench="Radar 4",
                   domain="vision", score=round(raw / 1.5, 6), raw=round(raw, 6), max=150,
                   usd=round(mean(t["cost_usd"] for t in tasks), 10),
                   minutes=round(mean(t["model_elapsed_seconds"] for t in tasks)/60, 6),
                   n=4, repeats=1, success=None, estimated=True, url=RADAR,
                   version=source["protocol"], tool="Codex Radar OAuth · "+source["round_id"],
                   notes="四题小样本。实际单题墙钟均值。作者端 API 等价费用，不含失败和评审。子代理费用覆盖未知。"
                   + ("并行数量、完整成本未知。" if effort == "ultra" else ""),
                   fullCost=None, subagentCost=None)


def frontier(board, report):
    table = report.split("</table>")[0]
    assert table.count("231/231") == 5 and table.count("23/23") == 5
    for r in csv.DictReader(board.splitlines()):
        name, vendor, effort = r["model"], r["lab"], r["effort"]
        mid = None
        if vendor == "OpenAI":
            if name not in GPT.values():
                continue
            effort = "xhigh" if effort == "extra-high" else effort
            if effort not in LEVELS:
                continue
            mid = name.lower().replace(" ", "-")
        elif name not in ALTERNATE | {"Opus 5.5", "Sonnet 5.5", "Haiku 5.5", "Gemini 4 Neon"}:
            continue
        model = ("Claude " if vendor == "Anthropic" else "") + name
        n, judged = int(r["passed_of"]), int(r["n"])
        price = float(r["mean_usd"]) if r["mean_usd"] else None
        partial = n != 23 or judged != 23
        notes = "仅计代码质量。功能通过率单列。解题端 API 等价估算，额外费用未知。"
        if name == "GPT-6.2 Sol":
            assert r["protocol"] == "code-quality-maintenance-v3.31"
            assert n == judged == int(r["passed"]) == 23
            notes += "隐藏行为 231/231，五档均饱和。"
        if name in ALTERNATE:
            notes += "评委更换，仅查阅。"
        if partial:
            notes += f"判分 {judged} 题，功能分母 {n} 题，样本不齐，仅查阅。"
        if name == "GPT-6 Luna" and partial:
            notes += "超时任务未计费。"
        if vendor == "Meta":
            notes += "借用其他版本费率，费用弃用。"
            price = None
        if vendor == "DeepSeek":
            notes += "谷时价格。"
        score = round(float(r["code_quality"]), 2)
        yield dict(id=model+" · "+effort, model=model, modelId=mid, vendor=vendor,
                   region="中国" if vendor=="DeepSeek" else "美国", effort=effort,
                   org="VulcanBench", bench="VB v4", domain="code", score=score,
                   raw=score, max=100, usd=price, minutes=round(float(r["mean_minutes"]), 3),
                   n=n, judged=judged, repeats=1, success=int(r["passed"]), estimated=True,
                   url=VB+r["report"], version=r["protocol"], tool=r["harness"], notes=notes,
                   excluded=partial or name in ALTERNATE, fullCost=None,
                   **({"excludesFailures": True} if partial else {}))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--files", nargs=3, type=Path, metavar=("RADAR", "BOARD", "REPORT"))
    parser.add_argument("--date", required=True)
    args = parser.parse_args()
    inputs = ([p.read_bytes() for p in args.files] if args.files else
              [urlopen(url, timeout=45).read() for url in (RADAR, BOARD, REPORT)])
    for url, payload in zip((RADAR, BOARD, REPORT), inputs):
        print(hashlib.sha256(payload).hexdigest(), url)
    if tuple(hashlib.sha256(b).hexdigest() for b in inputs[:2]) != INPUTS:
        raise ValueError("Publisher data changed. Review rounds, protocols and hashes before updating.")
    rows = [*radar(json.loads(inputs[0])), *frontier(*(s.decode("utf-8-sig") for s in inputs[1:]))]
    assert len(rows) == 74
    assert sum(r["org"] == "Codex Radar" for r in rows) == 23
    assert len({(r["id"], r["bench"]) for r in rows}) == len(rows)
    for row in rows:
        row["date"] = args.date
    for name, excluded in [("core", False), ("core-extra", True)]:
        selected = [r for r in rows if r.get("excluded", False)==excluded]
        print(name, len(selected))
        (DATA / (name+".json")).write_bytes((json.dumps(selected, ensure_ascii=False, indent=2)+"\n").encode())


if __name__ == "__main__":
    main()
