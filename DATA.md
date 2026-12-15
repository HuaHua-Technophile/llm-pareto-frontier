# Data and attribution

Reviewed 2026-12-15. The [MIT license](LICENSE) applies to original code and documentation. Third-party rights remain with their owners. Source links enable verification and do not imply endorsement. This project packages no third-party logos, model weights, benchmark prompts or original task artifacts. The preview is a screenshot of this application. The favicon is an original inline SVG.

| Source | Role and terms | Included material |
|---|---|---|
| [LiveBench 2.0](https://livebench.ai/) | Results credited to LiveBench, sponsored by Abacus.AI. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Selected scores, normalized labels, domain assignments, timing conversions and per-task costs. See [input files and changes](data/global.md). |
| [Terminal-Bench 4.1](https://www.tbench.ai/?efforts=all) | Official board and task project. Individual execution identities remain uncertain. No general republication grant assumed. | Selected aggregate trial counts and calculated averages. No task content or traces. |
| [VulcanBench](https://vulcanbench.com/leaderboard.html) | Suite author, evaluator and publisher. Its [code license](https://github.com/morganlinton/VulcanBench/blob/main/LICENSE) is Apache-2.0. Separate website licensing is unresolved. | Selected summary statistics with rounded quality and timing. No copied reports or code. |
| [Codex Radar](https://codexradar.com/en/) | Evaluator and publisher. No blanket redistribution permission identified. | Independent four-task aggregates from the [published round](https://codexradar.com/data/codex-four-task-results.json). No answer artifacts or individual runs. |
| [OpenAI](https://developers.openai.com/api/docs/models) | Vendor documentation for supported efforts and [subagent behavior](https://learn.chatgpt.com/docs/agent-configuration/subagents). | Configuration facts and links only. No vendor self-scores. |
| [Artificial Analysis](https://artificialanalysis.ai/terms-of-use) | Section 2 restricts site reuse. The [brand kit](https://artificialanalysis.ai/brand-kit/) distinguishes individual citations from dataset redistribution. | No AA observations or derived scores. The AA switches allow the absence of observations to be audited. |

For each included suite, follow the links in [core evidence](data/core.md) or [global evidence](data/global.md) to check scope, cost exclusions, releases and collection instructions. The denormalized row fields are factual measurements or project calculations. Unknown expense components remain unknown. Before reusing third-party data beyond the reported summaries, verify the applicable terms directly with the publisher.

The two scoring inputs are [core.json](data/core.json) and [global.json](data/global.json). [core-extra.json](data/core-extra.json) documents incomplete or alternate-judge observations outside scoring. Changes to public URLs may affect future collection. Use the tagged files to reproduce the release.
