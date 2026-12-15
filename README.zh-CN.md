# 大模型性价比前沿

[English](README.md) · **简体中文** · [在线使用](https://huahua-technophile.github.io/llm-pareto-frontier/) · [下载离线版](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v1.0.0/llm-pareto-frontier.html) · [校验值](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v1.0.0/SHA256SUMS)

写代码、跑 Agent 或做调研时，预算能买到怎样的表现？选一组任务，看看哪些模型在同样花费下得分更高。点选模型就能查到它用了哪个档位、做了多少题。来源链接旁列出了费用涵盖的项目。

![GPT 与全球模型的两张独立任务图](docs/preview.png)

2026 年 12 月 15 日采集。**正式前沿为空。** 公开版有 33 个综合探索点。两张图默认展示不同任务，左图用费用倍数，右图用每题美元。要跨图比较，请先选相同任务和单位。

## 按自己的工作分配权重

以编程占七成、Agent 占三成为例，在顶部选择「编程开发」。打开「调整权重」，可以看到编程为 70、Agent 为 30。取消勾选后该项归零，再勾选会恢复原值。要单独设置费用组合，取消成本联动。机构和题库也能按能力、成本分别开关。

只测过编程的配置覆盖了需求的 70%，无法参与正式排名。本批数据在这个预设下缺少跨机构共同配置，综合图会留空。可以切到 VB v4、LiveBench Coding 和 Terminal-Bench 4.1 分别比较。切回「综合均衡」再选「综合」，可看跨任务探索结果。

例如预算为 1×，默认综合探索选择 GPT-6.2 Sol medium。预算基准来自各任务中这个配置的平均花费。换题库、覆盖范围或计费条件，选择就会变化。分享链接包含设置，不包含本地授权数据。

## 怎么读数据

- [Codex Radar 与 VulcanBench](data/core.md) 有 13 个同名同档配置。两者的任务环境不同，留一校准的平均绝对差为 12.82 个百分位。Sol 五档在 VulcanBench 都通过 23 项任务和 231 项隐藏检查，能力轴只保留代码质量。ultra 的四题对照没有完整子代理费用。
- [LiveBench 与 Terminal-Bench](data/global.md) 缺同条件 Sol medium，保留单榜美元。字节跳动和通用知识专榜在本批缺测。未标费用细项均为未知。
- [数据授权](DATA.md) 说明各来源的使用范围。公开版没有 AA 记录。持有授权的用户可在权重窗口导入本地 JSON 数组，字段参照 data/core.json。org 填 AA，bench 以「AA 」开头并用英文，url 指向该机构原页，分数用百分制，费用用每题美元。导入只影响当前页面，刷新后需重新载入。不要分享受限记录及其衍生结果。

单榜显示百分制原分。跨榜使用共同配置的中秩百分位，先在领域内按机构和题库计算，再加权汇总。指数不能当成功率。正式能力要求所选领域全覆盖，单家评测机构最多占 25%，同题库合计最多占 10%。正式成本至少需要两个独立来源。

同任务费用比 R 为每题平均费用除以参照的每题平均费用。综合倍数使用 exp(Σw ln R / Σw)，只对正数计算。每次成功成本用包含失败的总费用除以真实成功次数。费用为来源披露范围内的折算值，未核验完整账单。

一个配置花费不高于另一配置，得分不低于对方，且至少一项更优，就支配对方。完全重合的点全部保留。拐点取归一化对数成本和得分平面上高于端点连线最远的点。详见[计算方法](METHOD.md)和[逐机构剔除与扰动复算](docs/audit.json)。

## 本地复现

使用 Node.js 24 和 pnpm 10.30.3，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm report
```

双击 dist/llm-pareto-frontier.html 即可离线运行。站点首页和离线文件来自同一次构建。pnpm report 生成 docs/audit.json。采集脚本使用 Python 3.10 或更高版本，原始链接会更新，复现实验请使用对应版本的 JSON 快照。

更新数据前请阅读[贡献指南](CONTRIBUTING.md)，确认题数和计费范围与来源版本一致。跑完测试再比较前沿变化。项目原创代码采用 [MIT 许可](LICENSE)。[版本记录](CHANGELOG.md)
