![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="llm-pareto-frontier"></a>📈 LLM Pareto Frontier</h1>

<div align="center">
  <a href="#guide-2"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-3"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-5"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 [简体中文](README.zh-CN.md) · **English** · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 Live demo](https://pareto.hua31.com/en/?lang=en) · [Global models](https://pareto.hua31.com/en/global.html?lang=en) · [⬇ Download offline HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [Sources](https://pareto.hua31.com/en/?lang=en#sources)<br>**v2.0.3** · [Download offline HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=en)<br>[Models](https://pareto.hua31.com/en/models/) · [Providers](https://pareto.hua31.com/en/providers/) · [Benchmarks](https://pareto.hua31.com/en/benchmarks/) · [Compare](https://pareto.hua31.com/en/compare/) · [Methodology](https://pareto.hua31.com/en/methodology/) · [Reports](https://pareto.hua31.com/en/reports/)

</div>

<div align="center">

Search the ranking and select several configurations to compare. Pinch to zoom on mobile. The published report uses a fixed 1× budget. Changing the chart budget affects only your analysis.

</div>

<div align="center">

Which model and reasoning effort fit your workload and budget? This interactive AI model comparison plots LLM benchmark scores against cost per task. Compare GPT settings on one chart and international models on another. The site and offline file support seven languages.

</div>

<div align="center">

[![GPT composite comparison in the Chinese interface](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

**Local development build, 27 December 2026.** The site and release links above describe the previous public version. Open the newly built `dist/llm-pareto-frontier.html` for this revision. The snapshot spans 15–27 December. See the [field verification report](docs/source-check.json) for version changes and the precision checked at each source. No configuration qualifies for the formal frontier. The [GPT](https://pareto.hua31.com/en/?lang=en) and [global](https://pareto.hua31.com/en/global.html?lang=en) pages both start with the composite benchmark and relative cost. Use **Side by side** to display both charts. Select a chart title to edit its task, filters or budget. Weights are shared. **Within budget** restricts the ranked set and includes the boundary. Without it, the budget only changes the recommendation and reference line. Paired CSV and JSON exports identify each chart and unit. JSON also includes calibration, unranked candidates and field verification. The multi-source filter initially retains only GPT configurations in this snapshot. Use the global page’s single-source option to see other providers. The offline page runs locally in a modern browser.

![Local paired view at 1× with single-source configurations included](docs/paired-local.png)

## Formal eligibility

Select a point or a ranked configuration to inspect each gate and the evidence still required. The selector includes configurations without coordinates. **Missing evidence only** checks active domain keys as well as both coordinates. **Within budget** excludes unknown prices. The [default report](docs/qualification.json) covers all 94 ordinary configurations. All 56 with coordinates fail coverage, evaluator and bank caps, verification and observed-spend requirements. Of these, 47 also fail the sample floor and 36 lack a second cost source. Counts overlap.

The offline view and JSON export include supplemental observations. Their source protocols, instrument units and release dates remain separate. See [collection notes](METHOD.md). Run `node qa/qualification.mjs` to check the rendered report against its exported values in an offline browser.

## ✨ New in v1.1

[Artificial Analysis comparison](https://pareto.hua31.com/en/?lang=en#aa) · [50 source reviews](https://pareto.hua31.com/en/?lang=en#sources)

The app includes 363 observations across 18 task suites, 25 quarantined results and a separate comparison of 12 published Artificial Analysis configurations. Of 94 ordinary configurations, 56 have exploratory coordinates. By default 20 qualify for the multi-source view. Uncheck **Multiple sources only** to inspect the rest. Single-source results can exaggerate apparent value when other tasks are missing.

<a name="guide-2"></a>

## 🎯 Try a decision

1. Select Radar 4 with a 1× budget. The reference is GPT-6.2 Sol medium on those four tasks. Switch to VB v4 to inspect coding performance against its own reference.
2. In the top toolbar select **Coding**. This requests 70% coding and 30% agent work. A model with only coding evidence covers 70% of the request. Any score based on that subset is exploratory.
3. Choose **Composite** in either chart for cross-suite evidence. For the 70/30 preset, Sol and Terra have both software engineering and agent evidence. The cost mix may follow ability or use independent inputs. Disable a source to refit calibration. Clear an axis to suspend it. Ordinary model filters affect the candidate set only.
4. Check the task count, effective shares and missing evidence before accepting a budget result. Save your weights or use **Share settings** to reproduce the view with the same snapshot.

<a name="guide-3"></a>

## 📊 What the axes measure

Single benchmarks retain their native 0–100 scores. For eligible cross-evaluator comparisons we map scores to midrank percentiles on a shared configuration set. Within each domain, evaluator and benchmark weights determine the domain score. The capability index is the weighted mean of domain scores. It cannot predict a success rate.

For each task suite, `R = mean USD per task / reference mean USD per task`. We combine positive ratios as `exp(Σ w ln R / Σ w)`. Suites lacking the reference keep their own USD scale. Cost per success requires actual success counts and includes failed attempts within the reported scope. No cross-suite dollar conversion is assumed.

A point dominates another if it costs no more and scores at least as high, with one strict improvement. Exact ties survive together. The knee maximizes the positive gap above the chord after scaling log cost and score to the unit interval. Endpoints and task weights can change that choice.

Formal admission requires full selected coverage, verified measurements, at most 25% capability weight per evaluator, at most 10% per question bank and two independent cost sources, among other [quality gates](METHOD.md). Read the [sensitivity audit](docs/audit.json) for source exclusions, concentration, budget choices and rank comparisons.

## 📚 Data and limits

- [Coding and visual tasks](data/core.md) cover VulcanBench Frontier v4 code quality and Codex Radar's four-task round. The current combined comparison uses 10 common settings across five independent boards. Each task keeps its own run environment. Unknown subagent charges limit ultra to a small separate comparison.
- [LiveBench 2.0 × 7](data/global.md) · USD
- [Bug Hunt Bench](data/bughunt.md), [Agents' Last Exam](data/ale.md) and [AI BENCHY](data/reason.md) add coding, agent and mixed-task evidence. [Vals AI](data/vals.md) contributes six independent task views from one publisher.
- [Source permissions](DATA.md) explain the separate Artificial Analysis Intelligence Index v5.0.2 comparison. The public AA reference does not enter custom domain weights. Compare four axis combinations on eight matched model-effort labels in the sensitivity panel.

<a name="guide-5"></a>

## 🛠 Reproduce the local build

Use Node.js 24 and pnpm 10.30.3. The single HTML bundles the data and application. The website, offline HTML and exported SVGs use only fonts installed on the viewing device.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

With Chrome installed, run `node qa/paired.mjs` and `node qa/paired-layout.mjs` for offline checks. Run `node collect/verify-live.mjs` for a read-only comparison against public feeds. Save its output separately for review. Exit code 1 means incomplete coverage. With `--strict`, code 2 flags changes that require review.

Open `dist/llm-pareto-frontier.html` directly. The site builds separate GPT and global HTML pages. The single offline file uses local hash navigation. Tests include an independent recalculation of calibration, weights, costs, dominance and budget choices. The report writes `docs/audit.json`. For a new data cut, follow the [collection and review steps](CONTRIBUTING.md) using Python 3.10 or later. Live sources can change after publication.

[Contribute](CONTRIBUTING.md) · [MIT software license](LICENSE) · [Release notes](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/tag/v2.0.3)
