# LLM Pareto Frontier

**English** · [简体中文](README.zh-CN.md) · [Live demo](https://huahua-technophile.github.io/llm-pareto-frontier/) · [Download offline HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v1.0.0/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v1.0.0/SHA256SUMS)

Which model and reasoning effort fit your workload and budget? This interactive AI model comparison plots LLM benchmark scores against cost per task. Compare GPT settings on one chart and international models on another. The interface is in Simplified Chinese.

![Two independent task comparisons in the Chinese interface](docs/preview.png)

**15 December 2026 snapshot.** No configuration qualifies for the formal frontier. The default charts show separate exploratory workloads, with different units. Choose the same benchmark and unit on both sides before comparing positions. Published costs are estimates. The offline page runs locally in a modern browser.

## Try a decision

1. Start on Radar 4 with a 1× budget. The reference is GPT-6.2 Sol medium on those four tasks. Switch to VB v4 to inspect coding performance against its own reference.
2. In the top toolbar select **编程开发**. This requests 70% coding and 30% agent work. A model with only coding evidence covers 70% of the request. Any score based on that subset is exploratory.
3. Return to **综合均衡**, then choose **综合** in a chart to inspect cross-suite evidence. The 70/30 preset has no qualifying cross-lab anchors in this release. The cost mix may follow ability or use independent inputs. Disable a source to refit calibration. Clear an axis to suspend it. Ordinary model filters affect the candidate set only.
4. Check the task count, effective shares and missing evidence before accepting a budget result. Save your weights or use **分享配置** to reproduce the view with the same snapshot.

## What the axes measure

Single benchmarks retain their native 0–100 scores. For eligible cross-evaluator comparisons we map scores to midrank percentiles on a shared configuration set. Within each domain, evaluator and benchmark weights determine the domain score. The capability index is the weighted mean of domain scores. It cannot predict a success rate.

For each task suite, `R = mean USD per task / reference mean USD per task`. We combine positive ratios as `exp(Σ w ln R / Σ w)`. Suites lacking the reference keep their own USD scale. Cost per success requires actual success counts and includes failed attempts within the reported scope. No cross-suite dollar conversion is assumed.

A point dominates another if it costs no more and scores at least as high, with one strict improvement. Exact ties survive together. The knee maximizes the positive gap above the chord after scaling log cost and score to the unit interval. Endpoints and task weights can change that choice.

Formal admission requires full selected coverage, verified measurements, at most 25% capability weight per evaluator, at most 10% per question bank and two independent cost sources, among other [quality gates](METHOD.md). Read the [sensitivity audit](docs/audit.json) for source exclusions, concentration, budget choices and rank comparisons.

## Data and limits

- [Coding and visual tasks](data/core.md) cover VulcanBench Frontier v4 code quality and Codex Radar's four-task round. Their 13 shared model-effort labels give 12.82 percentile points of leave-one-out disagreement. Each task keeps its own run environment. Unknown subagent charges limit ultra to a small separate comparison.
- [Global evidence](data/global.md) covers seven LiveBench suites and Terminal-Bench 4.1. Both lack the medium reference. ByteDance and a dedicated general knowledge suite remain gaps.
- [Source permissions](DATA.md) explain why Artificial Analysis has zero weight in the public snapshot. AA-only comparisons lack observations.

## Reproduce v1.0.0

Use Node.js 24 and pnpm 10.30.3 in a checkout of this release. The build reads checked-in data and has no runtime dependencies.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm report
```

Open `dist/llm-pareto-frontier.html` directly. The site uses the same bytes in `dist/index.html`. Tests include an independent recalculation of calibration, weights, costs, dominance and budget choices. The report writes `docs/audit.json`. For a new data cut, follow the [collection and review steps](CONTRIBUTING.md) using Python 3.10 or later. Live sources can change after publication.

[Contribute](CONTRIBUTING.md) · [MIT software license](LICENSE) · [Release notes](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/tag/v1.0.0)
