# Data and attribution

Reviewed 2026-12-15. The [MIT license](LICENSE) applies to original code and documentation. Third-party rights remain with their owners. Source links enable verification and do not imply endorsement. This project packages no third-party logos, model weights, benchmark prompts or original task artifacts. The preview is a screenshot of this application. The favicon is an original inline SVG.

| Source | Role and terms | Included material |
|---|---|---|
| [LiveBench 2.0](https://livebench.ai/) | Results credited to LiveBench, sponsored by Abacus.AI. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Selected scores, normalized labels, domain assignments, timing conversions and per-task costs. See [input files and changes](data/global.md). |
| [Terminal-Bench submissions](https://github.com/harbor-framework/terminal-bench/blob/main/leaderboard/SUBMIT.md) | External submissions accepted. | All 17 public board entries removed on 2026-12-25. |
| [VulcanBench](https://vulcanbench.com/leaderboard.html) | Suite author, evaluator and publisher. Its [code license](https://github.com/morganlinton/VulcanBench/blob/main/LICENSE) is Apache-2.0. Separate website licensing is unresolved. | Selected summary statistics with rounded quality and timing. No copied reports or code. |
| [Codex Radar](https://codexradar.com/en/) | Evaluator and publisher. No blanket redistribution permission identified. | Independent four-task aggregates from the [published round](https://codexradar.com/data/codex-four-task-results.json). No answer artifacts or individual runs. |
| [OpenAI](https://developers.openai.com/api/docs/models) | Vendor documentation for supported efforts and [subagent behavior](https://learn.chatgpt.com/docs/agent-configuration/subagents). | Configuration facts and links only. No vendor self-scores. |
| [Artificial Analysis](https://artificialanalysis.ai/terms-of-use) | Section 2 restricts site reuse. The [brand kit](https://artificialanalysis.ai/brand-kit/) distinguishes individual citations from dataset redistribution. | Limited citations of the [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/leaderboards/models/), Cost per Task and Time per Task as displayed on 2026-12-15. The figure retains the original names, configuration labels, dates and source credit. No AA feed, prompts or table download. |

The new evidence pages cover [Bug Hunt Bench](data/bughunt.md), [ALE](data/ale.md), [AI BENCHY](data/reason.md) and [Vals](data/vals.md). [UC Berkeley RDI](https://agents-last-exam.org/leaderboard) ALE 1.1 results are selected and converted into per-task summaries under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [AA comparison](https://artificialanalysis.ai/models/comparisons/) is a dated external check, not a license to redistribute the underlying dataset. To reproduce the figure, check the four OpenAI releases at max, the four additional Sol effort labels and the four named global comparators on the linked model pages. The citation constants in src/aa.js follow the leaderboard precision (whole index points, cents and tenths of a minute). Ratios and ranks are project calculations and can differ from calculations with unpublished precision. The index covers AA-Briefcase, AutomationBench-AA, Terminal-Bench 4.1, FrontierCode-AA 2.0, AA-Omniscience, GDP.pdf, HLE-Diamond, CritPt v2 Hard and Terminal-Bench-Science. Do not count them again as independent scores.

For each included suite, follow the links in [core evidence](data/core.md) or [global evidence](data/global.md) to check scope, cost exclusions, releases and collection instructions. The denormalized row fields are factual measurements or project calculations. Unknown expense components remain unknown. Before reusing third-party data beyond the reported summaries, verify the applicable terms directly with the publisher.

[catalog.js](catalog.js) reads six scoring inputs, [core.json](data/core.json), [global.json](data/global.json), [bughunt.json](data/bughunt.json), [ale.json](data/ale.json), [vals.json](data/vals.json) and [reason.json](data/reason.json). [core-extra.json](data/core-extra.json) documents incomplete or alternate-judge observations outside scoring. Changes to public URLs may affect future collection. Use the tagged files to reproduce the release.

## Evaluator audit, 2026-12-25

The 2026-12-15 inputs were audited for execution provenance, not rerun. A publisher must document its own evaluation or collect public human votes. A link to a benchmark, a vendor announcement, a submission review or an aggregator alone does not establish who ran a test. This rule applies before weighting to scores, costs and times. The site accepts settings imports only.

| Executor | Included rows | Evidence and scope |
|---|---:|---|
| [LiveBench](https://livebench.ai/) | 203 | Abacus AI suite runs, 29 configurations across seven tasks, release 20261106. |
| [Vals AI](https://www.vals.ai/benchmarks) | 40 | Six independently evaluated tasks. Nine rows lack usable costs. |
| [Product Compass](https://github.com/phuryn/bug-hunt-bench) | 34 | Pawel Huryn, paired repository runs and public receipts. |
| [VulcanBench](https://vulcanbench.com/leaderboard.html) | 26 | Morgan Linton's Frontier v4 reports. Another 25 independent rows remain quarantined for protocol differences and are never ranked. |
| [Codex Radar](https://codexradar.com/en/?station=codex) | 23 | Four-task author runs only, including three separate ultra entries. |
| [UC Berkeley RDI](https://agents-last-exam.org/leaderboard) | 19 | All matched model, harness, score and cost in the [v1.1 feed](https://agents-last-exam.org/api/demo/leaderboard/v1.1). Checked external markers separately on the leaderboard. Qwen4-Max and Gemini 4 Carbon, Argon and Hydrogen were external and absent from the selected rows. |
| [AI BENCHY](https://aibenchy.com/methodology/) | 18 | Operator-run repeated API calls on private questions. |

The [AA index](https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index) independently runs its components. Its 12 v5.0.2 comparisons and the [v5.1.1 Flash comparison](https://artificialanalysis.ai/models/comparisons/kimi-k3-2-flash-vs-deepseek-v4-1-flash) remain separate from domain weighting and from each other. Tencent's OSWorld self-report and the derived prior-version figure were removed. [Arena](https://help.arena.ai/articles/7011479247-how-to-see-ai-rankings-in-arena-leaderboards) qualifies as public preference evidence, without a matching mean task cost for this frontier.

The 50-entry source directory retains links without scores for 36 entries outside this reviewed set. This is not a claim that all 36 are vendor runs. Retiring the 17 unverified Terminal-Bench rows removed 17 labels without calibrated costs. Of 94 ordinary configurations, 56 have exploratory coordinates and 20 meet the default multi-source filter. Their ranking did not change. Reproduce with pnpm report and pnpm test. Before replacing the snapshot, verify the actual evaluator per batch, check external participant flags and review the release digest in scripts/check-evidence.mjs.
