# Global task evidence, 15 December 2026

## LiveBench 2.0

Results by [LiveBench 2.0](https://livebench.ai/), sponsored by Abacus.AI, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include model selection, domain assignment, tool and effort labels, time conversion and per-task costs. No endorsement is implied.

The release label [20261106](https://livebench.ai/data/20261106/notes.json) identifies the suite. Models were added later. We used the [score table](https://livebench.ai/data/20261106/table.csv), [suite definitions](https://livebench.ai/data/20261106/categories.json), [cost totals and task counts](https://livebench.ai/data/20261106/cost.csv) and [inference times](https://livebench.ai/data/20261106/llm_time.csv). The model metadata displayed by the leaderboard supplies effort labels. The modelId field preserves the release key. Official provider endpoint versions and separate runner versions were unavailable. The / LB suffix prevents pooling these runs with other harnesses.

LiveBench publishes one mean score per suite and model. An infrastructure failure remaining after one rerun earns zero under the original protocol. Mean grades include partial credit. Rounded grades cannot recover exact successes. Each suite's cost is its published total divided by its own nq field. This includes model calls at list rates with cached inputs and excludes fixed starting states and auxiliary harness calls. Failed attempts, cache writes, reasoning, external tools and subagent charges cannot be audited individually. Time is mean inference seconds divided by 60 only when the measured count matches the task count. Wall time is unknown. Neither source's aggregate cost is a verified invoice.

| Suite | Tasks | Domain and evidence |
|---|---:|---|
| Coding | 24 | Software engineering, fixes to a frozen codebase |
| Agentic | 18 | Agents, extended development and operations |
| Browser | 25 | Agents, web interaction |
| Research | 22 | Professional work, rubric-graded reports |
| Design | 25 | Visual and structural instructions for documents and presentations |
| Data Analysis | 150 | Office work, short table operations |
| Reasoning | 202 | Logic, spatial and perspective questions |

These suites share one evaluator. The publisher's weighted overall score never enters the dataset. The seven suites produce 203 rows for 29 configurations. In particular, the release notes identify a choice of xhigh for Claude Fable 5.2 after comparison with max. This creates selection risk. Small suites and long-running agent trials can have substantial noise. No per-run confidence interval is inferred. Training contamination cannot be ruled out.

## Coverage and reproduction

Only LiveBench runs remain. The 2026-12-25 audit removed all 17 Terminal-Bench board entries because the [submission pipeline](https://github.com/harbor-framework/terminal-bench/blob/main/leaderboard/SUBMIT.md) accepts external runs and the actual runner for each selected record was unconfirmed. AA independently executes its own tests. LiveBench lacks the Sol medium reference, so use USD per task.

Run Python 3.10+ from the repository root, passing a **new** temporary path. For example in PowerShell run `python collect/global.py "$env:TEMP/global-candidate.json"`. The standard-library collector fetches official public files, validates the suite identity and denominators, then writes only the selected records. Compare changes to data/global.json before adopting a new snapshot. The source pages can change in place. To reproduce the published chart exactly, use the versioned JSON from the release commit.
