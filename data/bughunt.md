# Bug Hunt Bench, 2026-12-15

Pawel Huryn (Product Compass) developed, evaluated and published [Bug Hunt Bench](https://bughunt.productcompass.pm/). The [project's licensing statement](https://github.com/phuryn/bug-hunt-bench#author-and-license) specifies MIT. The linked [board](https://bughunt.productcompass.pm/data/benchmark.json) and [receipts](https://bughunt.productcompass.pm/results/runs.csv) remain with the author. This snapshot contains independently calculated statistics and short factual labels. No task code, logs or answer keys are copied.

One workload is a complete two-repository run. There are 45 planted defects in one repository and 60 in the other. We count one paired workload because the 105 scoring checks share context. Repeated trials do not create new repositories. The score is 100 times the mean completely repaired count divided by 105. Extra discoveries and partial fixes do not earn credit. A binary workload success condition is unavailable. The recorded time adds agent minutes for both repositories, excluding installation and health checks. Contention on the shared machine, judgment errors and prior exposure are unresolved.

The collector uses active Codex CLI rows for all four selected GPT releases and their five observed regular settings. It adds the featured non-OpenAI configurations with published list-rate or billed costs. Historical superseded rows and alternate harness comparison rows are excluded. Non-GPT names carry / BHB to avoid cross-harness pooling. GPT labels allow exploratory cross-task comparison only. CLI versions, launch dates and usage conditions differ. Results measure the recorded software combinations. Backend snapshots, retries, tool charges, cache pricing, child usage and all-in bills are unverified.

Mean costs come from the individual USD receipts except for Sol max, Sol xhigh and Terra max. The publisher corrected those aggregate costs and omitted the irreconcilable per-run figures. For these three we use the corrected mean without manufacturing receipts. DeepSeek and Kimi report invoices or credit deltas. Other selected rows estimate token cost at list rates. The common denominator of $3.22 for Sol medium is estimated, so ratios remain exploratory even if the numerator was billed.

Run `python collect/bughunt.py --date 2026-12-15 candidate.json` with a new temporary output path and the correct collection date. For the historical snapshot append `--files BOARD_JSON RUNS_CSV` with authorized copies. Original SHA-256 fingerprints follow in that order. Mutable sources require fresh review.

```
70f4edc03596080b33c58dc024f5521f529be42b39c04972118d2c31a11fa4da
ab9101094e40fce8bf0aae3014f193f470826a204cea89b980bf604278eadf07
```
