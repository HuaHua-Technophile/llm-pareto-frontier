![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="大模型性价比前沿"></a>📈 大模型性价比前沿</h1>

<div align="center">
  <a href="#guide-1"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-2"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-3"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 **简体中文** · [English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 在线使用](https://pareto.hua31.com/?lang=zh-CN) · [全球模型](https://pareto.hua31.com/global.html?lang=zh-CN) · [⬇ 下载离线版](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [数据来源](https://pareto.hua31.com/?lang=zh-CN#sources)<br>**v2.0.3** · [下载离线版](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [校验值](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=zh-CN)<br>[模型库](https://pareto.hua31.com/models/) · [厂商](https://pareto.hua31.com/providers/) · [评测基准](https://pareto.hua31.com/benchmarks/) · [模型对比](https://pareto.hua31.com/compare/) · [计算方法](https://pareto.hua31.com/methodology/) · [评测报告](https://pareto.hua31.com/reports/)

</div>

<div align="center">

在排名里搜索模型，点选多个配置对比。手机上可用双指缩放图表。评测报告固定用 1× 预算，调整图表预算只影响当前分析。

</div>

<div align="center">

写代码、跑 Agent 或做调研时，预算能买到怎样的表现？选一组任务，看看哪些模型在同样花费下得分更高。点选模型就能查到它用了哪个档位、做了多少题。来源链接旁列出了费用涵盖的项目。

</div>

<div align="center">

[![GPT 系列综合前沿](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

2026 年 12 月 15 日采集，12 月 25 日复核。剔除 17 条无法确认执行方的记录后，保留 7 家第三方的 363 条记录，覆盖 18 个评测项目。**正式前沿为空。** 94 个常规配置中有 56 个能计算探索坐标，默认显示能力和费用各有至少两家来源的 20 个配置。取消「综合限多源」可看其他点。[GPT 系列](https://pareto.hua31.com/?lang=zh-CN) 和 [全球模型](https://pareto.hua31.com/global.html?lang=zh-CN) 分页展示，首次打开都选「综合」，横轴用费用倍数。当前满足多源条件的配置都来自 OpenAI。全球页可一键查看含单源的其他厂商。

[查看 AA 对照](https://pareto.hua31.com/?lang=zh-CN#aa) · [逐项审阅 50 个来源和评测](https://pareto.hua31.com/?lang=zh-CN#sources)

AA 对照引用了 2026 年 12 月 15 日的 Artificial Analysis Intelligence Index v5.0.2。每个配置都能查到原指数和任务均费。与综合结果匹配的八个配置均为 GPT。只看这八个配置时，1× 预算下四种组合都选 Sol medium。换用 AA 的成本或能力，前沿上的其他配置会变。

<a name="guide-1"></a>

## 🎯 按自己的工作分配权重

以编程占七成、Agent 占三成为例，在顶部选择「编程开发」。打开「调整权重」，可以看到编程为 70、Agent 为 30。取消勾选后该项归零，再勾选会恢复原值。要单独设置费用组合，取消成本联动。机构和题库也能按能力、成本分别开关。

只测过编程的配置覆盖了需求的 70%，无法参与正式排名。选「综合」后可查看 Sol 和 Terra 的跨任务表现。想看每题费用，可分别切到 VB v4、Bug Hunt Bench 和 ALE 1.1。

例如预算为 1×，默认综合探索选择 GPT-6.2 Sol medium。预算基准来自各任务中这个配置的平均花费。换题库、覆盖范围或计费条件，选择就会变化。分享链接只保存设置和所选配置。

<a name="guide-2"></a>

## 📊 怎么读数据

- [Codex Radar 与 VulcanBench](data/core.md) 与 [Bug Hunt Bench](data/bughunt.md)、[Agents’ Last Exam](data/ale.md) 和 [AI BENCHY](data/reason.md) 共用 10 个配置校准。任务环境不同，五榜留一误差为 13.33 至 23.33 个百分位。Sol 五档在 VulcanBench 都通过 23 项任务和 231 项隐藏检查，能力轴只保留代码质量。ultra 的四题对照没有完整子代理费用。
- [LiveBench](data/global.md) 缺同条件 Sol medium，保留单榜美元。[Vals AI](data/vals.md) 的六个分项可分别查看。计量不全的九条记录保留成绩，暂停费用对比。字节跳动缺少可比记录。未标费用细项均为未知。
- [数据授权](DATA.md) 说明各来源的使用范围。AA 的原指数保留在独立对照中，避免把总分和子项重复计入自定义权重。只采纳独立第三方实测或公开投票。排除厂商自报和执行方不明的数据。切到综合排名可调整各项权重。

单榜显示百分制原分。跨榜使用共同配置的中秩百分位，先在领域内按机构和题库计算，再加权汇总。指数不能当成功率。正式能力要求所选领域全覆盖，单家评测机构最多占 25%，同题库合计最多占 10%。正式成本至少需要两个独立来源。

同任务费用比 R 为每题平均费用除以参照的每题平均费用。综合倍数使用 exp(Σw ln R / Σw)，只对正数计算。每次成功成本用包含失败的总费用除以真实成功次数。费用为来源披露范围内的折算值，未核验完整账单。

一个配置花费不高于另一配置，得分不低于对方，且至少一项更优，就支配对方。完全重合的点全部保留。拐点取归一化对数成本和得分平面上高于端点连线最远的点。详见[计算方法](METHOD.md)和[逐机构剔除与扰动复算](docs/audit.json)。

<a name="guide-3"></a>

## 🛠 本地复现

离线 HTML 内含程序和数据。网页版、离线版和导出的 SVG 都只使用查看设备上的字体，不下载字体文件。

使用 Node.js 24 和 pnpm 10.30.3，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

双击 dist/llm-pareto-frontier.html 即可离线运行。站点首页和离线文件来自同一次构建。pnpm report 生成 docs/audit.json。采集脚本使用 Python 3.10 或更高版本，原始链接会更新，复现实验请使用对应版本的 JSON 快照。

更新数据前请阅读[贡献指南](CONTRIBUTING.md)，确认题数和计费范围与来源版本一致。跑完测试再比较前沿变化。项目原创代码采用 [MIT 许可](LICENSE)。[版本记录](CHANGELOG.md)
