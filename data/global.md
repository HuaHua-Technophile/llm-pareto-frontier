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

## Terminal-Bench 4.1

The [official leaderboard](https://www.tbench.ai/?efforts=all) and [release](https://github.com/harbor-framework/terminal-bench/releases/tag/v4.1.0) identify the benchmark and version. The [task collection](https://hub.harborframework.com/datasets/terminal-bench/terminal-bench/5?tab=tasks) covers 66 tasks. Each selected configuration has 330 trials, implying five trials per task on average. We preserve the agent name, model label and native effort as a combined deployment choice. A change of harness can change the result. The official board is the publisher. Separate runner identities and possible vendor involvement are unresolved, so treat this as one provisional source for exploration.

For each of 17 selected configurations the score is 100 times reported successes divided by all trials. Mean time converts average trial seconds to minutes. Cost divides total reported USD by 330 including unsuccessful trials. The source's 95% half-width is in percentage points. The trial total is inappropriate as a count of independent tasks. Tool fees, token billing, retry coverage and discounted endpoints are unresolved. Only selected calculated statistics and factual counts appear here. No blanket permission to redistribute the underlying leaderboard, software, prompts or runs is assumed. This project's MIT license covers its own code.

## Coverage and reproduction

The selection favors recent family leaders, smaller variants and model-agent pairs. Tencent Hy4 and Hy4 Flash occur on Terminal-Bench only. Step 5 is a preview. We found no comparable ByteDance Seed or Doubao configuration with both score and cost on these two boards. There is no dedicated general knowledge suite here. Both boards lack GPT-6.2 Sol medium, so these costs remain in original task units. A shared max setting does not establish a conversion across different task suites.

Run Python 3.10+ from the repository root, passing a **new** temporary path. For example in PowerShell run `python collect/global.py "$env:TEMP/global-candidate.json"`. The standard-library collector fetches official public files, validates the suite identity and denominators, then writes only the selected records. Compare changes to data/global.json before adopting a new snapshot. The source pages can change in place. To reproduce the published chart exactly, use the versioned JSON from the release commit.
