"""Project public Radar measurements onto the reviewed core snapshot, without assets or answers.

python -B collect/radar-tasks.py [--file /path/to/codex-four-task-results.json] [--check]
"""
import argparse
import hashlib
import json
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

if __package__:
    from .common import DATA, write_json
    from .core import INPUTS, RADAR, radar
else:
    from common import DATA, write_json
    from core import INPUTS, RADAR, radar

FIELDS = {"combined": "score", "pompeii": "score100", "pelican": "score", "candy": "correct"}


def extract(payload):
    digest = hashlib.sha256(payload).hexdigest()
    if digest != INPUTS[0]:
        raise ValueError("Review the changed publisher file with the core snapshot first")
    source = json.loads(payload)
    stored = [r for r in json.loads((DATA / "core.json").read_bytes()) if r["org"] == "Codex Radar"]
    summary = {r["id"]: r for r in radar(source)}
    if len(summary) != len(stored) or set(summary) != {r["id"] for r in stored}:
        raise ValueError("Configuration mismatch")
    collected, = {r["date"] for r in stored}
    rows = []
    for record in stored:
        key = record["id"]
        if any(record[k] != summary[key][k] for k in ("raw", "score", "usd", "minutes", "tool", "version")):
            raise ValueError(f"Summary mismatch for {key}")
        run, = [r for r in source["rows"] if (r["model"], r["effort"]) == (record["modelId"], record["effort"])]
        for task, field in FIELDS.items():
            t = run[task]
            start, end = t["model_started_at"], t["model_completed_at"]
            delta = (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()
            if abs(delta - t["model_elapsed_seconds"]) > 0.01:
                raise ValueError(f"Elapsed time mismatch for {key} {task}")
            if not t["source_cost_kind"] == t["cost_kind"] == "api_equivalent_estimate":
                raise ValueError("Review changed cost basis")
            rows.append(dict(
                id=key, modelId=run["model"], effort=run["effort"], task=task,
                selector=t["selector"], field=field, raw=t[field], max=1 if field == "correct" else 100,
                weight=source["task_weights"][task], usd=t["cost_usd"], costKind=t["cost_kind"],
                seconds=t["model_elapsed_seconds"], startedAt=start, completedAt=end,
            ))
    boundary = source["version_boundary"]
    return dict(
        org="Codex Radar", bench="Radar 4", url=RADAR, version=source["protocol"],
        round=source["round_id"], sha256=digest, collected=collected, verifiedAt=source["verified_at"],
        judge=source["judge"], environment=boundary["environment_boundary"],
        pompeiiVersion=boundary["pompeii_prompt_version"], pricingSha256=source["pricing_projection_sha256"],
        rows=rows,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file", type=Path)
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    if args.file:
        snapshot = extract(args.file.read_bytes())
    else:
        request = Request(RADAR, headers={"User-Agent": "llm-pareto-frontier/2", "Accept": "application/json"})
        with urlopen(request, timeout=45) as response:
            snapshot = extract(response.read())
    path = DATA / "radar-tasks.json"
    if args.check:
        if snapshot != json.loads(path.read_bytes()):
            raise ValueError("Task snapshot mismatch")
    else:
        write_json(path, snapshot, replace=True)
    print(len(snapshot["rows"]), snapshot["round"], snapshot["sha256"])
