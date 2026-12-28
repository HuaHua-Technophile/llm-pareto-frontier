"""Shared identifiers and snapshot format for the Python collectors."""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
GPT = {name.lower().replace(" ", "-"): name for name in
       ("GPT-6.3 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna")}


def write_json(path, data, *, replace=False):
    content = json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    with path.open("w" if replace else "x", encoding="utf-8", newline="\n") as out:
        out.write(content)
