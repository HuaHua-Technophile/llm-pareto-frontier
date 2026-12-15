# Reading the axes

Run `pnpm report` for the complete machine-readable audit. The script reads the checked-in snapshot, holds the budget at 1× and writes the [audit](docs/audit.json) to docs/audit.json. All thresholds below are research settings. The audit uses equal initial weights for labs and for benchmarks within a lab. Both axes start with 30% code, 30% agents, 15% office work, 10% general understanding, 10% math/science and 5% vision and instruction following. The two axes can have different mixtures.

## Scope and duplicate control

Each measurement belongs to a configuration, an actual evaluator and a benchmark protocol. Collectors must disambiguate incompatible harnesses and versions before adding records. A name shared across leaderboards is insufficient evidence. A new mirror must specify `originOrg` and `originBench`, and a derivative must identify its parent bank in `family`. Keep original rows only. The engine canonicalizes source names and deduplicates on configuration, evaluator and benchmark, keeping the last matching row. Identical bank names pool their effective shares even across labs. Removal discards the entire canonical evaluator before calibration. The cross-task reference population consists of matching model and effort labels accepted by the collectors. Codex Radar and VulcanBench used separate runs and tasks. Cross-task alignment cannot establish equal runtime environments, so all such results here remain exploratory.

## Calibration

Use a single selected benchmark in its original 0–100 scale. When mixing benchmarks, enumerate distinct intersections of configuration sets with at least five members and four distinct scores per eligible scale. For each intersection check pairs from different evaluators. Require Spearman correlation of at least 0.4 for the pair and a leave-one-out disagreement of at most 25 percentile points for each admitted scale. Prefer cohorts with at least eight shared configurations, then more distinct eligible evaluators, then more shared configurations. Ties follow input order. This selection measures compatibility within this sample and can favor related scales. Correlation does not determine weights. Ordinary display filters never take part. The source menu and domain selection do trigger recalibration.

For score x on scale b, the mapped score is 100 × (count below x + 0.5 × count equal to x) / anchor count. Hold out each anchor in turn from both empirical distributions. Compare the held-out percentile to the other member of the pair, or to their mean for an additional scale. The mean absolute difference must be at most 25 percentile points. This is cross-scale disagreement conditional on the chosen cohort, not out-of-sample accuracy on future models. Unmapped scales stay in separate reports. Above the largest anchor, scores tie at 100. Inspect original scores before interpreting any tie. Percentiles do not measure success probability.

Inspect saturation at ≥98 and ≤2 points and track the range across effort levels per model. A constant scale has zero influence. The scale factor is max(0.1, 1 − larger saturation fraction). Halve it when the mean model range is below twice the mean reported standard error or below two points when error is missing. The latter is a screening assumption. The quality score and functional score of a coding task have separate noise properties. We omit the saturated Sol functional series entirely. Overlap, incomplete fee records and judgment changes are discussed in [core evidence](data/core.md).

## Weights and eligibility

For each configuration normalize positive domain inputs, then normalize active lab inputs in each domain, then normalize benchmark inputs within that lab and domain. Multiply the three shares. Before the last normalization multiply each benchmark input by the following factor.

- min(1, √(n / 100)), with missing n treated as one for reliability only
- × 0.8 if fewer than two documented repeats
- × 1 / (1 + SE / 10) for positive reported SE in score points, otherwise × 0.8
- × 0.25 for flagged contamination and × 0.5 for flagged stale measurements
- × scale factor on the ability side only

These are transparent heuristics. In a singleton group a positive multiplier cancels, so the quality checks and admission criteria matter more than fine adjustments. Coverage is the sum of requested proportions represented by eligible evidence. Missing domains may redistribute mass for a partial exploratory reading only. A disabled axis stays empty. A 70/30 code/agent mix with only code observations has 70% coverage and cannot enter a formal ranking.

The domain score is the conditional weighted mean within that domain. The capability index is the domain-weighted sum. Formal admission requires all selected domains on both axes, at least eight calibration anchors, verified measurements and n ≥ 30 throughout. Each evaluator may contribute at most 25% of ability and each original bank at most 10%, checked after missingness and normalization. Costs need at least two independent evaluators. Ultra needs full fee coverage. Inputs that break these rules retain their chosen weights.

| Grade | Rule |
| --- | --- |
| A | Meets all gates, observed costs, n ≥ 100 and ≥2 repeats throughout, ≥3 cost labs |
| B | Meets all gates with observed costs and falls short of A |
| C | Meets gates with estimates, each validated on ≥10 held-out observations with mean absolute percentage error ≤20% |
| D | Both coordinates available, insufficient evidence for A–C |
| N/A | One or both coordinates absent |

Only A and B qualify for formal results. High-trust filtering requires explicit verification and observed charges. The snapshot has no such claims. A new collector must substantiate verification, task independence, tool equivalence, validated estimates and all provenance flags. Unknown contamination and dependence cannot be ruled out.

## Expenses and decisions

Match GPT-6.2 Sol medium within each evaluator and task protocol. Divide mean cost per attempted task by its positive reference cost. Combine positive ratios as exp(Σ w log R / Σ w). No bridge or dollar conversion is fitted. Original task dollar estimates remain available on their own scales. Per-success cost divides the total over all included attempts by actual successes, using mean × n × repeats if no explicit total is supplied. Unknown success and zero successes have no numeric cost per success. Charges beyond the published scope remain unknown.

Sort by cost ascending and score descending. Keep strict improvements and identical coordinates. Choose the highest score within the inclusive budget, breaking ties by lower cost and retaining identical points. Normalize the frontier's log costs and scores separately to [0,1]. Maximize normalized score minus normalized log cost. A positive maximum identifies the knees. A flat or two-point frontier has none. Recompute after dropping each endpoint cost and after multiplying one positive domain or benchmark weight by 0.8 or 1.2. These are deterministic stress tests.

## Audit interpretation

The audit omits ultra runs with incomplete fee coverage. It reports score ranks, fronts, knees, budget winners, coverage and changes for each source deletion, both AA-only axis permutations, the all-AA and mixed baselines, and the stress tests. The denominator is the initial configuration count. On common usable IDs it recomputes both fronts and divides intersection size by union size. Spearman is Pearson correlation of average ranks. Kendall uses [tau-b](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.kendalltau.html) with ties. An empty comparison or undefined correlation is null. Each axis reports the minimum, mean and maximum effective share over the displayed baseline cohort, including zeros for absent labs. HHI sums squared lab shares per configuration. Effective source count is its reciprocal, averaged after inversion.

The 2026-12-15 snapshot has 111 ordinary configuration labels plus three separate ultra observations. Of 56 grade D coordinate pairs, 20 have at least two evaluators on each axis. This additional exploration filter applies by default to the combined panel and its audit. Turn it off to include single-source points, which can be based on one short test. No formal configuration qualifies. Single-task panels retain their own candidates. The 20 matched configurations are all GPT variants, and coverage of requested domains ranges from 35% to 75%.

Sol and Terra at five effort settings give ten shared anchors. Leave-one-out disagreements in percentile points are 15.56 for Radar 4 and VB v4, 13.33 for Bug Hunt Bench, 20.00 for ALE and 23.33 for AI BENCHY. Endpoints, toolchains and task portfolios differ. Both axes average HHI 0.376 and 3.06 effective sources. The 1× choice is Sol medium. The log-cost knee is Sol xhigh. A 20% single-weight perturbation leaves those choices unchanged. Removing the cheapest endpoint changes the knee to Luna xhigh. Removing Bug Hunt Bench eliminates a positive knee. Removing Berkeley RDI changes the knee to Luna max. Do not generalize this result to all work.

## External comparison

Artificial Analysis Intelligence Index v5.0.2 is an independent reference with fixed task weights. We never assign this composite to one domain, split its average expense into task categories or pool it with component scores. The separate figure uses published values at leaderboard precision, including $0.41 per task for Sol medium. The AA-to-reference ratio and decision overlays are project calculations. Disabling AA suppresses the corresponding comparison axis. The original custom index is unaffected. No independent bill is inferred.

The four scenarios use the intersection of available model-effort labels with exact spelling. The initial union is 115 (111 ordinary configurations plus four new external labels). The AA-only, mixed and custom axes jointly have 12, 8 and 20 usable configurations respectively. Ranking, knees and frontier comparisons in these four rows are recomputed only for the same eight matched configurations. Each task mix has its own Sol medium denominator. Mixed axes test sensitivity across environments and must not be treated as a measured run. The pure AA versus custom score correlations are 0.9762 (Spearman) and 0.9286 (Kendall), and the cost correlations are 0.9524 and 0.8571. The frontier Jaccard is 5/7. All four scenarios choose Sol medium at 1×. The comparison sample is small, entirely GPT and not representative of the global leaderboard.
