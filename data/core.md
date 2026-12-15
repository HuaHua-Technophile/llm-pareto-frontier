# Coding and visual task evidence • 2026-12-15

## Configuration boundaries

[OpenAI model catalog](https://developers.openai.com/api/docs/models) lists low, medium, high, xhigh and max for gpt-6.3-astra, gpt-6.2-sol, gpt-6.1-terra and gpt-6-luna. Only those five regular settings enter this snapshot. The extra-high spelling in VulcanBench is normalized to xhigh for OpenAI only. Native labels for other labs follow the published leaderboard, where canonical endpoint IDs are unknown.

[Subagent documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents) describes proactive delegation in ultra. Only the [Codex Radar four-task run](https://codexradar.com/data/codex-four-task-results.json) demonstrates an ultra observation for Astra, Sol and Terra here. It gives no such observation for Luna. This does not establish API availability or prove that any specific child ran. Child counts, billing coverage, hardware, exact client build and complete spend are unknown.

## Radar 4

Codex Radar evaluated and published this OAuth round on 2026-12-14. The clock covered 07:53:07–09:28:06 UTC across all configurations. The disclosed environment includes provider-only TLS, blocked direct network, original image input and preinstalled image libraries. GPT-6.3 Astra max judged the visual outputs, creating a potential same-family bias. Task authorship beyond the suite and model revision hashes are unverified.

The four-task protocol codex-four-weighted-150-v2 uses 60 points for combined visual reasoning, 45 for Pompeii, 22.5 for Pelican and 22.5 for Candy. One accepted observation per task gives a total out of 150. We convert it to 100 points by dividing by 1.5. All 23 selected totals match the [publisher's four-task table](https://codexradar.com/en/) within 0.0051 points. The separate five-task table has different weights and results. Two tasks overlap with the combined task. Treat this as one small, correlated test of image use and instruction following.

Mean API-equivalent solver cost and mean measured end-to-end minutes use the same four accepted runs with equal weights. Grading and failed attempts are omitted. Completion of an accepted run does not establish task success. Radar confirms that Terra's standard-rate estimate counts cache reads separately and includes reasoning in output. Other billing details, including cache writes, search, tools, retries and child usage, remain unverified. Wall times are per-task means, not elapsed time across concurrent jobs.

| Model | Setting | Points / 150 | USD equivalent / task | Wall min / task |
|---|---|---:|---:|---:|
| GPT-6.3 Astra | max | 127.50 | 1.7961 | 12.23 |
| GPT-6.3 Astra | ultra | 132.00 | 1.2418 | 8.75 |
| GPT-6.2 Sol | max | 131.40 | 0.4127 | 9.51 |
| GPT-6.2 Sol | ultra | 131.40 | 0.2265 | 5.54 |
| GPT-6.1 Terra | max | 136.73 | 0.1503 | 6.38 |
| GPT-6.1 Terra | ultra | 110.92 | 0.0411 | 1.99 |

## VB v4

VulcanBench developed, ran and published the [archived Frontier v4 suite](https://vulcanbench.com/leaderboard.html). The board was updated 2026-12-09. We use this version for its shared 23 tasks and Sol reference. Results from newer suite versions cannot substitute for missing observations. The [Sol report](https://vulcanbench.com/benchmarks/swe-v4-gpt62-sol-v331.html) confirms all five levels passed 23/23 tasks and 231/231 hidden checks per level. We use only Code quality, rounded to hundredths. Functional counts support descriptive success metrics only. The combined score's standard error does not measure Code quality uncertainty. The observed Sol quality range of 70.31–71.91 lacks a validated significance threshold.

The [publisher CSV](https://vulcanbench.com/assets/data/swe-v4-board.csv) records one run per task, harness, judge protocol, average duration and estimated solver costs. The main comparison keeps 23 judged runs, a 23-task pass denominator and the common Muse Spark 1.3 / Grok 4.6 panel under the documented frozen rubric. Individual missing judge ratings remain possible, including one Sol low result with Muse alone. These are comparisons of model and harness bundles on shared tasks. Cross-harness differences cannot be attributed to the model alone. CLI changes, uncertain contamination and pricing dates limit inference.

For complete runs, per-success solver cost equals 23 times the mean equivalent cost divided by the number passed, including the cost of failed tasks within the 23. Further expenses such as retries outside those runs are unknown. Published list-rate equivalents derived from solver receipts do not establish actual subscription charges. Never add estimated reasoning or cache charges on top. Additional fee categories and child coverage are unverified.

The supplementary file excludes 25 observations from scoring because judges changed or sample coverage differs. Fable 5.2, Grok 4.7, DeepSeek V4.1 Flash and Muse Wonder Full used replacement judges. Grok lacks a price. Muse pricing relied on a different model, so we omit it. Luna max and xhigh had unpriced timeouts. Never use incomplete costs to calculate success cost.

## Acquisition and reuse

The [VulcanBench repository](https://github.com/morganlinton/VulcanBench/blob/main/LICENSE) uses Apache-2.0. We do not presume that license covers separately published reports. No broad redistribution license was identified for the Radar records. This project publishes selected numerical summaries and independent calculations only. It does not mirror source pages, original tables, prompts, logs, images or generated answers. Consult each publisher before further reuse. The code license covers original software only.

Run Python 3.10+ from the repository root with `python collect/core.py --date 2026-12-15` only for the matching snapshot. The URLs are mutable. To use authorized local copies append `--files RADAR_JSON BOARD_CSV SOL_REPORT_HTML` in that order. The script prints SHA-256 fingerprints and rejects changes to the two machine-readable sources. The report page may change its layout, so only its two saturation counts are gated. A changed round or protocol requires review before updating the snapshot date and recomputing. These fingerprints identify the original inputs in order.

```
3d0ebafdd5e5eb600742e7905066d9ef8fc5c4ad1b8a61962d7e6f766e1c489c
fe2e49425842906f3e618b928d9920919b78882eb3d09119c9e61b0a4d42deae
6cb9de6834884a03cfa15eeac49c0b67f9237cdaa808f04ef07cc80fa2be8309
```
