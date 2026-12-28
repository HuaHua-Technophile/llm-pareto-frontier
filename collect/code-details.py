"""Derive read-only drilldowns. Never add task rows to the scoring pool."""
import csv
import hashlib
import io
import json
import sys
from pathlib import Path
from statistics import mean
from urllib.request import urlopen

DATA = Path(__file__).resolve().parents[1] / "data"
PINS = {
    "gpt6-luna-v316": "52a5aaf87d02911c19d18878244b21f1f1d8d8625d76033b9543bf7353d6d7a9",
    "gpt61-terra-v329": "675280d82beeceeb5b2f6111190feb8dbce2651cc3352a758c9464f8a676a0d1",
    "gpt62-sol-v331": "481100057dc8898596d3b0b2e1e2cc27ee1eb1629582e217ee2c64d109b4088d",
    "bhb": "ce2b74535e37e9ce5508ef2c91ee709d7fe0a5d0ebecc4e1963ff793ca2b2c63",
}
sources = {}
def source(name):
    url = ("https://bughunt.productcompass.pm/results/runs.csv" if name == "bhb"
           else f"https://vulcanbench.com/assets/data/swe-v4-{name}/runs.csv")
    raw = urlopen(url, timeout=45).read()
    if hashlib.sha256(raw).hexdigest() != PINS[name]:
        raise ValueError(f"Recheck protocol, version and run selection for {url}")
    sources[name] = dict(url=url, sha256=PINS[name])
    return list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))

def read(name):
    return json.loads((DATA / (name + ".json")).read_bytes())

def number(value):
    return float(value) if value else None

def build():
    tables = {key: source(key) for key in PINS}
    items = []
    for row in read("core") + read("core-extra") + read("bughunt"):
        if row["vendor"] != "OpenAI" or row["org"] not in ("VulcanBench", "Bug Hunt Bench"):
            continue
        base = {k: row[k] for k in ("id", "modelId", "bench", "version", "effort", "tool")}
        if row["bench"] == "VB v4":
            name = row["url"].split("swe-v4-")[-1].removesuffix(".html")
            runs = [x for x in tables[name] if x["effort"].replace("extra-high", "xhigh") == row["effort"]]
            assert len(runs) == len({x["task"] for x in runs}) == 23
            for x in runs:
                assert x["judged_under"] == row["version"] and x["model"] == name.rsplit("-v",1)[0].replace("-","")
                items.append(dict(**base, source=name, task=x["task"], run=x["run_id"],
                    nativeEffort=x["effort"], cli=x["solver_cli_version"], start=x["started_at"],
                    end=x["finished_at"], score=number(x["code_quality"]), functional=number(x["functional_pct"]),
                    fixed=number(x.get("hidden_behaviours_fixed")), checks=number(x.get("hidden_behaviours")),
                    seconds=float(x["duration_s"]), usd=number(x["estimated_usd"]), tokens=number(x["raw_tokens"]),
                    cached=number(x.get("cached_input_tokens")), output=number(x.get("output_tokens")),
                    reasoning=number(x.get("reasoning_output_tokens")), timeout=x.get("finished")=="False",
                    excluded=bool(row.get("excluded"))))
            if not row.get("excluded"):
                assert abs(mean(float(r["estimated_usd"]) for r in runs) - row["usd"]) < 0.000002
                assert abs(mean(float(r["duration_s"]) for r in runs)/60 - row["minutes"]) < 0.0006
                assert abs(mean(float(r["code_quality"]) for r in runs) - row["score"]) < 0.0051
        else:
            runs = [x for x in tables["bhb"] if x["row_status"] == "live" and x["model_id"] == row["modelId"]
                    and x["effort"] == row["effort"] and x["harness"]+" · "+x["harness_version"] == row["tool"]]
            assert len(runs) == row["repeats"]
            for x in runs:
                assert x["cost_kind"] == row["costKind"]
                assert int(x["fixed_of_45"]) + int(x["fixed_of_60"]) == int(x["fixed_of_105"])
                items.append(dict(**base, source="bhb", run=x["run"], date=x["date"], first=int(x["fixed_of_45"]),
                    second=int(x["fixed_of_60"]), fixed=int(x["fixed_of_105"]),
                    minutes=float(x["wall_min"]), usd=number(x["cost_usd"]), costKind=x["cost_kind"]))
            assert abs(mean(float(x["wall_min"]) for x in runs) - row["minutes"]) < 1e-8
            assert mean(int(x["fixed_of_105"]) for x in runs) == row["raw"]
            if any(x["cost_usd"] for x in runs):
                assert abs(mean(float(x["cost_usd"]) for x in runs) - row["usd"]) < 1e-8
    return dict(collected="2026-12-27", sources=sources, rows=items)

if __name__ == "__main__":
    result = build()
    with Path(sys.argv[1]).open("x", encoding="utf8", newline="\n") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(len(result["rows"]))
