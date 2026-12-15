"""Regenerate an exploratory snapshot. Python >= 3.10, standard library."""
import argparse
import csv
import io
import json
import re
import ssl
import time
import urllib.request
from datetime import date
from pathlib import Path

LB = "https://livebench.ai/"
RELEASE = "20261106"
TB = "https://www.tbench.ai/?efforts=all"
TB_ID = "947c0b13-1d0f-43e0-bd7b-7e5d8c16187a"
GPT = {"GPT-6.3 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna"}
SUITES = {
    "coding": ("Coding", "code"),
    "long_agentic": ("Agentic", "agent"),
    "browser": ("Browser", "agent"),
    "reasoning": ("Reasoning", "math"),
    "research": ("Research", "office"),
    "design": ("Design", "vision"),
    "data_analysis": ("Data Analysis", "office"),
}
# Selected families, no implied mapping of native effort settings.
VENDORS = {
    "美国": ["OpenAI", "Meta", "Anthropic", "Google", "xAI"],
    "中国": ["Alibaba", "Tencent", "DeepSeek", "Z.AI", "Moonshot AI", "Xiaomi", "StepFun", "MiniMax"],
    "法国": ["Mistral AI"],
}
REGION = {v: k for k, vs in VENDORS.items() for v in vs}


def fetch(url):
    for retry in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30, context=ssl.create_default_context()) as r:
                return r.read().decode("utf-8-sig")
        except OSError:
            if retry == 2:
                raise
            time.sleep(2 ** retry)


def table(name):
    rows = csv.DictReader(io.StringIO(fetch(f"{LB}data/{RELEASE}/{name}.csv")))
    result = {}
    for row in rows:
        assert row["model"] not in result
        result[row["model"]] = row
    return result


def livebench():
    path = re.search(r'src="\./(static/js/main\.[\w.]+js)"', fetch(LB))[1]
    js = fetch(LB + path)
    if "creativecommons.org/licenses/by/4.0/" not in js:
        raise ValueError("Recheck results license")
    costs, times = table("cost"), table("llm_time")
    for key, scores in table("table").items():
        if key.startswith("gpt-") and key not in {g.lower().replace(" ", "-") for g in GPT}:
            continue
        if key.startswith(("claude-fable-5.1", "gemini-3", "grok-4.6", "gemma-", "qwen3.")) or key in {"kimi-k3", "mistral-large-4"}:
            continue
        info = js.partition(f'"{key}":{{')[2].partition("}")[0]
        labels = dict(re.findall(r'(effort|displayName|organization):"([^"]+)"', info))
        vendor = labels.get("organization")
        if vendor not in REGION:
            continue
        effort = labels.get("effort", "未标注")
        model = labels["displayName"].removesuffix(f" ({effort})")
        if vendor == "OpenAI":
            assert model in GPT and effort == "max"
        for field, (suite, domain) in SUITES.items():
            if scores[field] in {"", "n/a"}:
                continue
            cost = costs[key]
            n = int(cost["nq_" + field])
            total = float(cost[field]) if cost[field] else None
            t = times.get(key, {})
            minutes = None
            if t.get(field) and int(t["n_" + field]) == n:
                minutes = float(t[field]) / 60
            yield dict(model=model+" / LB", vendor=vendor, modelId=key, effort=effort,
                       org="LiveBench", family="LiveBench 2.0", bench="LiveBench " + suite, domain=domain,
                       raw=float(scores[field]), n=n, repeats=1, success=None,
                       usd=total/n if total and n else None, totalUsd=total,
                       minutes=minutes, url=LB, version="2.0 / " + RELEASE,
                       tool="LiveBench 2.0", sourceKey=field,
                       notes="单次均分。按标价含缓存折算，不含初始状态与辅助调用。时间仅计推理，批次与题数不符时留空。")


def terminal():
    # Selected configurations only. Use published aggregate counts, not traces.
    page = fetch(TB).replace(r'\"', '"')
    assert '"title":"Terminal-Bench 4.1"' in page
    chosen = GPT | {"Opus 5.5", "Fable 5.2", "Gemini 4 Neon", "Hy4", "Hy4 Flash",
                    "Kimi K3.1 Pro", "Grok 4.7", "Qwen4 Max", "GLM 5.4",
                    "MiMo V2.6 Flash", "Muse Wonder", "DeepSeek V4.1 Flash 1017",
                    "Mistral Large 4"}
    for match in re.finditer(r'\{"id":"[^"]+","leaderboard_id":"' + TB_ID + '"', page):
        row = json.JSONDecoder().raw_decode(page[match.start():])[0]
        md, m = row["metadata"], row["metrics"]
        label = md["model_display"]["label"]
        if label not in chosen:
            continue
        vendor = md["model_org"]["label"].replace("Z.ai", "Z.AI")
        effort = md["reasoning_effort"]
        if vendor == "OpenAI" and effort != "max":
            continue
        tool = md["agent_display"]["label"]
        name = ("Claude " if vendor == "Anthropic" else "") + label
        trials = m["n_trials"]
        assert trials == 330 and abs(100*m["successes"]/trials - m["accuracy"]) < .01
        yield dict(model=name+" / "+tool, vendor=vendor, modelId=label, effort=effort,
                   org="Terminal-Bench", bench="Terminal-Bench 4.1", domain="agent",
                   raw=100*m["successes"]/trials, n=66, repeats=5, success=m["successes"],
                   usd=m["total_cost_usd"]/trials, minutes=m["avg_trial_duration_sec"]/60,
                   url=TB, version="4.1 / " + row["updated_at"][:10], tool=tool,
                   ci95HalfWidth=m["accuracy_ci95_half_width"],
                   notes="官方榜单。执行方未逐项确认。成功次数除以 330，费用及耗时按尝试均摊，计费细项未知。")


def snapshot():
    result = [*livebench(), *terminal()]
    ids = set()
    for r in result:
        r.update(id=r["model"] + " · " + r["effort"], region=REGION[r["vendor"]],
                 date=date.today().isoformat(), estimated=True, max=100, score=r["raw"])
        key = (r["id"], r["bench"])
        assert key not in ids and 0 <= r["score"] <= 100 and r["n"] > 0
        ids.add(key)
    expected = dict(coding=24, long_agentic=18, browser=25, reasoning=202,
                    research=22, design=25, data_analysis=150)
    for suite, n in expected.items():
        selected = [r for r in result if r.get("sourceKey") == suite]
        if len(selected) != 29 or any(r["n"] != n for r in selected):
            raise ValueError("Review the changed LiveBench cohort or task counts")
    if sum(r["org"] == "Terminal-Bench" for r in result) != 17:
        raise ValueError("Review changed Terminal-Bench coverage")
    for source in ("Terminal-Bench", "LiveBench"):
        assert GPT <= {r["model"].split(" / ")[0] for r in result if r["org"] == source}
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("output", type=Path, help="New JSON file for review")
    data = snapshot()
    with cli.parse_args().output.open("x", encoding="utf8", newline="\n") as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write("\n")
