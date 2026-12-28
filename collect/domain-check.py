"""Read-only GPT cross-check. Run python -B collect/domain-check.py NEW_PATH.json.

Uses the existing standard-library collectors. Separate from the scored snapshot:
never pool toolchains, new releases, subgrades or partial measurements.
"""
from datetime import datetime, timedelta, timezone
import csv
import io
import json
import re
import sys
from pathlib import Path

import vals

lb = __import__("global")
DATE = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
RELEASE = "20261216"
BASE = lb.LB + "data/" + RELEASE + "/"
VALS = "https://www.vals.ai"
MODELS = {k: v for k, v in vals.MODELS.items() if v in lb.GPT}
SOURCES = {}
SUITES = {
    **vals.SUITES,
    "hlab": ("HLAB-Vals-1.1", 120, 120),
    "terminal-bench-science": ("Terminal-Bench-Science", 70, 70),
}
TOOLS = {
    "hlab": "Harvey",
    "terminal-bench-science": "Mini-SWE-agent",
    "programbench": "mini-SWE-agent",
    "code-migration-v1-1": "Pi",
    "fabv2-1": "FAB v2 (6 tools)",
    "emb-v1-1": "EMB shared harness",
    "tax_agent_bench": "Tax Agent shared harness (5 tools)",
    "legal_research": "Legal Research shared harness (5 tools)",
}
HARNESS = {"Codex": "0.163.0", "Pi": "1.5.0", "OpenCode": "1.18.29"}
SUBSET = {"code_migration": 25, "programbench": 30, "swebench_multimodal": 40,
          "terminal_bench": 35, "vcb": 25}
SCIENCE = {"life_sciences": 19, "physical_sciences": 17, "mathematical_sciences": 17,
           "engineering_sciences": 9, "earth_sciences": 8}


def identity(model, mid, effort, suffix):
    if model not in lb.GPT or effort not in ("max", "medium"):
        raise ValueError((model, effort))
    return dict(id=f"{model} / {suffix} · {effort}", baseId=f"{model} · {effort}",
                model=model, modelId=mid, effort=effort, date=DATE, evidenceOnly=True,
                max=100, scoreUnit="%", fullCost=None, wallMinutes=None, success=None)


def table(url):
    rows = list(csv.DictReader(io.StringIO(lb.fetch(url))))
    keyed = {r["model"]: r for r in rows}
    if len(rows) != len(keyed):
        raise ValueError("Duplicate rows: " + url)
    return keyed


def livebench():
    script = lb.LB + re.search(r'src="\./(static/js/main\.[\w.]+js)"', lb.fetch(lb.LB))[1]
    js = lb.fetch(script)
    if RELEASE not in js or "creativecommons.org/licenses/by/4.0/" not in js:
        raise ValueError("Review LiveBench release and license")
    urls = {k: BASE + k + ".csv" for k in ("table", "cost", "llm_time")}
    urls.update(breakdown=BASE + "breakdown.json", notes=BASE + "notes.json", metadata=script)
    SOURCES["LiveBench"] = urls
    scores, costs, times = [table(urls[k]) for k in ("table", "cost", "llm_time")]
    breakdown = json.loads(lb.fetch(urls["breakdown"]))
    if "not comparable" not in lb.fetch(urls["notes"]):
        raise ValueError("Review changed release notes")
    for mid, model in MODELS.items():
        key = mid.split("/")[1]
        meta = js.partition(f'"{key}":{{')[2].partition("}")[0]
        if f'displayName:"{model}"' not in meta or 'effort:"max"' not in meta:
            raise ValueError("Check effort for " + key)
        for field, (name, domain) in lb.SUITES.items():
            detail = breakdown["Long Agentic" if field == "long_agentic" else name]
            parts = [dict(name=p["name"], n=p["tasks"],
                          raw=detail["models"][key]["scores"][p["name"]]) for p in detail["parts"]]
            n = sum(p["n"] for p in parts)
            cost, time = costs[key], times[key]
            count, total = int(cost["nq_" + field]), float(cost[field])
            timed = int(time["n_" + field])
            seconds = float(time[field]) if time[field] else None
            if (seconds is None) != (timed == 0):
                raise ValueError("Review time coverage " + key + "/" + field)
            expected_time = int(time["nq_" + field])
            notes = "标价折算，不含初始状态及辅助调用。只计推理时间。"
            if timed != n or expected_time != n:
                notes += "时间表计量单位数与题数不同，不能换算为每题时间。"
            if field in ("design", "coding"):
                notes += "新版评分或任务已变，不能与 20261106 版比较。"
            if any(p["raw"] > 100 for p in parts):
                notes += "原榜子项超过 100，保留原数，不截断或参与评分。"
            yield dict(**identity(model, key, "max", "LB"), org="LiveBench",
                       bench="LiveBench " + name, sourceKey=field, domain=domain,
                       url=urls["table"], tool="LiveBench 2.0", version="2.0 / " + RELEASE,
                       raw=float(scores[key][field]), parts=parts, repeats=1, n=n, expected=n,
                       rawCost=total, costUnit="USD/suite", costCount=count,
                       usd=total / n if count == n else None,
                       rawTime=seconds, timeUnit="s/inference unit", timeCount=timed,
                       timeExpected=expected_time, minutes=seconds / 60 if timed == expected_time == n else None,
                       notes=notes)


def figure(slug):
    url = VALS + "/benchmarks/" + slug
    page = lb.fetch(url)
    charts = vals.Charts()
    charts.figures = []
    charts.feed(page)
    links = set(re.findall(r'href="(/_astro/benchmark_view_[\w.-]+\.json)"', page))
    SOURCES[slug] = {"page": url}
    if not charts.figures:
        link, = links
        SOURCES[slug]["figure"] = VALS + link
        charts.figures.append(json.loads(lb.fetch(VALS + link)))
    view = charts.figures[0]
    meta = view["metadata"]
    if meta["slug"] != slug or meta["runner"] != "external":
        raise ValueError(slug)
    if slug == "harness-benchmark" and not all(v in page for v in HARNESS.values()):
        raise ValueError("Check harness versions")
    return meta, view["tasks"]


def vals_rows(slug):
    meta, tasks = figure(slug)
    subset = slug == "harness-benchmark"
    science = slug == "terminal-bench-science"
    if not subset and meta["benchmark"] != SUITES[slug][0]:
        raise ValueError("Check benchmark version " + slug)
    for field in SUBSET if subset else ["overall"]:
        for mid, row in sorted(tasks[field].items()):
            if subset:
                if not mid.startswith("openai/gpt-6.2-sol-medium-"):
                    continue
                model = "GPT-6.2 Sol"
                harness = row["harness"]
                tool = harness + " " + HARNESS[harness]
                suffix = "Vals · " + harness
                bench = "Harness Benchmark / " + meta["tasks"][field]
                n = expected = SUBSET[field]
            else:
                if mid not in MODELS:
                    continue
                model, suffix = MODELS[mid], "Vals"
                bench, n, expected = SUITES[slug]
                tool = row.get("harness") or meta.get("harness") or TOOLS[slug]
            effort = row["reasoning_effort"]
            if effort != ("medium" if subset else "max") or row["provider"] != "OpenAI":
                raise ValueError((slug, mid, effort))
            measured = row.get("token_tasks_measured")
            turns = (row.get("turn_metrics") or {}).get("tasks_measured")
            parts = []
            if science:
                for part, count in SCIENCE.items():
                    item = tasks[part][mid]
                    if item["reasoning_effort"] != effort:
                        raise ValueError((part, mid))
                    parts.append(dict(name=meta["tasks"][part], n=count, raw=item["accuracy"]))
            domain = ("code" if subset or slug in ("programbench", "code-migration-v1-1")
                      else "math" if science else "office")
            notes = "原榜每测试费用与延迟。Token 计量数及回合统计数均非延迟样本数，完整账单和墙钟未核。"
            if measured != expected:
                notes += "费用计量未覆盖或覆盖数未知。"
            if subset:
                notes += "筛选后的 155 题子集，工具链独立，不可为其他评测提供参照。"
                if field == "programbench":
                    notes += "采用至少通过 95% 隐藏测试的口径。"
            if science:
                notes += "跨学科总分，数学仅为其中 17 题，未提供数学子项的单独费用和延迟。"
            yield dict(**identity(model, mid, effort, suffix), org="Vals AI", bench=bench,
                       sourceKey=slug + "/" + field, domain=domain, url=SOURCES[slug]["page"],
                       version=f"{meta['updated']} / {meta['version']}", tool=tool, runner=meta["runner"],
                       raw=row["accuracy"], se=row["stderr"], parts=parts, repeats=1 if science else None,
                       n=n, expected=expected, rawCost=row["cost_per_test"], costUnit="USD/test",
                       costCount=measured, usd=row["cost_per_test"] if measured == expected else None,
                       rawTime=row["latency"], timeUnit="s/test", timeCount=None, minutes=None,
                       turnCount=turns, tokenTotals=row.get("token_totals"), maxOutputTokens=row.get("max_output_tokens"),
                       notes=notes)


def main(path):
    rows = list(livebench())
    for slug in [*SUITES, "harness-benchmark"]:
        rows.extend(vals_rows(slug))
    if len(rows) != 70 or len({(r["id"], r["bench"]) for r in rows}) != len(rows):
        raise ValueError("Review changed coverage")
    if sum(len(r["parts"]) for r in rows) != 131:
        raise ValueError("Review changed subgrades")
    for row in rows:
        if not 0 <= row["raw"] <= 100 or row["rawCost"] <= 0 or (row["rawTime"] is not None and row["rawTime"] <= 0):
            raise ValueError(row["id"])
        if row["parts"] and sum(p["n"] for p in row["parts"]) != row["n"]:
            raise ValueError(row["bench"])
    with path.open("x", encoding="utf-8", newline="\n") as out:
        json.dump(dict(date=DATE, sources=SOURCES, rows=rows), out, indent=2, ensure_ascii=False, allow_nan=False)
        out.write("\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
