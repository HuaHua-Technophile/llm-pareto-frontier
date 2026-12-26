![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="llm-pareto-frontier"></a>📈 LLM Pareto Frontier</h1>

<div align="center">
  <a href="#guide-2"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-3"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-5"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 [简体中文](README.zh-CN.md) · [English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · **日本語** · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 オンライン版](https://pareto.hua31.com/ja/?lang=ja) · [世界のモデル](https://pareto.hua31.com/ja/global.html?lang=ja) · [⬇ オフライン版 HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [出典](https://pareto.hua31.com/ja/?lang=ja#sources)<br>**v2.0.3** · [HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=ja)<br>[モデル](https://pareto.hua31.com/ja/models/) · [提供元](https://pareto.hua31.com/ja/providers/) · [ベンチマーク](https://pareto.hua31.com/ja/benchmarks/) · [比較](https://pareto.hua31.com/ja/compare/) · [計算方法](https://pareto.hua31.com/ja/methodology/) · [評価レポート](https://pareto.hua31.com/ja/reports/)

</div>

<div align="center">

ランキングからモデルを検索し、複数の設定を選んで比較できます。スマートフォンでは指2本でグラフを拡大できます。公開レポートの予算は1倍で固定しており、グラフの予算変更は手元の分析にだけ反映されます。

</div>

<div align="center">

どのモデルと推論レベルがあなたのワークロードと予算に適合しますか?このインタラクティブな AI モデルの比較では、LLM ベンチマーク スコアをタスクあたりのコストに対してプロットします。あるチャートで GPT 設定を比較し、別のチャートで国際モデルを比較します。 Web サイトとオフライン ファイルは 7 つの言語をサポートしています。

</div>

<div align="center">

[![GPT · 简体中文](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

2026 年 12 月 15 日のスナップショット。正式なフロンティアに該当する構成はありません。 GPT ページとグローバル ページは両方とも、複合ベンチマークと相対コストから始まります。各ページには 1 つのグラフが表示されます。マルチソース フィルターは、最初はこのスナップショットに GPT 構成のみを保持します。他のプロバイダーを表示するには、グローバル ページの単一ソース オプションを使用します。オフライン ページは、最新のブラウザーでローカルに実行されます。

## ✨ v1.1 の新機能

[Artificial Analysis](https://pareto.hua31.com/ja/?lang=ja#aa) · [50 件のソースレビュー](https://pareto.hua31.com/ja/?lang=ja#sources)

このアプリには、18 のタスク スイートにわたる 363 の観察結果、25 の隔離された結果、および 12 の公開されたArtificial Analysis構成の個別の比較が含まれています。 94 の通常の構成のうち、56 に探索座標があります。デフォルトでは、20 がマルチソース ビューの対象となります。マルチソース フィルターのチェックを外して残りを検査します。他のタスクが欠けている場合、単一ソースの結果は見かけの価値を誇張する可能性があります。

<a name="guide-2"></a>

## 🎯 モデルの選び方

1. 1 倍の予算を持つ Radar 4 を選択します。これら 4 つのタスクに関するリファレンスは GPT-6.2 Sol mediumです。 VB v4 に切り替えて、独自の基準と比較してコーディング パフォーマンスを検査します。
2. 上部のツールバーで「コーディング」を選択します。これには、70% のコーディングと 30% のエージェント作業が必要になります。コーディング証拠のみを含むモデルは、リクエストの 70% をカバーします。そのサブセットに基づくスコアはすべて探索的なものです。
3. クロススイートの証拠については、いずれかのチャートで 「総合」 を選択します。 70/30 プリセットの場合、Sol と Terra はソフトウェア エンジニアリングとエージェントの証拠の両方を持っています。コスト構成は能力に従う場合もあれば、独立したインプットを使用する場合もあります。校正を再調整するにはソースを無効にします。軸をクリアして一時停止します。通常のモデル フィルターは候補セットのみに影響します。
4. 予算結果を受け入れる前に、タスク数、有効シェア、不足している証拠を確認します。ウェイトを保存するか、共有設定を使用して、同じスナップショットでビューを再現します。

<a name="guide-3"></a>

## 📊 軸が測定するもの

単一のベンチマークは、ネイティブの 0 ～ 100 のスコアを保持します。適格な相互評価者を比較するために、共有構成セットの中間ランクのパーセンタイルにスコアをマッピングします。各ドメイン内で、評価者とベンチマークの重みによってドメイン スコアが決まります。能力指数は、ドメイン スコアの加重平均です。成功率を予測することはできません。

各タスクスイートについて、「R = タスクあたりの平均 USD / タスクあたりの参照平均 USD」。正の比率を「exp(Σ w ln R / Σ w)」として結合します。参照がないスイートは、独自の USD スケールを保持します。成功あたりのコストには実際の成功数が必要であり、報告された範囲内の失敗した試行も含まれます。クロススイートのドル換算は想定されていません。

ある点の費用が他の点以下で、スコアが同等以上であり、少なくとも一方で優れていれば、その点は他の点を支配します。費用とスコアが両方とも同じ場合は両方を残します。費用の対数とスコアをそれぞれ 0～1 に正規化し、両端を結ぶ直線より上にある点のうち、縦方向の差が最大の点を屈曲点とします。両端の位置やタスクの重みによって結果は変わります。

正式な承認には、とりわけ、選択された完全なカバレッジ、検証済みの測定値、評価者あたり最大 25% の能力加重、質問バンクあたり最大 10%、および 2 つの独立したコストソースが必要となります。ソースの除外、濃度、予算の選択、ランクの比較については、感度監査をお読みください。 [METHOD.md](METHOD.md) · [audit.json](docs/audit.json)

## 📚 データと制限

- コーディングおよびビジュアル タスクでは、VulcanBench Frontier v4 コード品質と Codex Radar の 4 つのタスク ラウンドをカバーします。現在の結合比較では、5 つの独立したボードにわたる 10 の共通設定が使用されます。各タスクは独自の実行環境を保持します。不明なサブエージェント料金は、ウルトラを小規模な個別の比較に制限します。 [core](data/core.md)
- [LiveBench 2.0 × 7](data/global.md) · USD
- Bug Hunt Bench、Agents' Last Exam、AI BENCHY により、コーディング、エージェントおよび混合タスクの証拠が追加されます。 Vals AI は、1 つのパブリッシャーから 6 つの独立したタスク ビューを提供します。 [bughunt](data/bughunt.md) · [ale](data/ale.md) · [reason](data/reason.md) · [vals](data/vals.md)
- ソース権限では、Artificial Analysis Intelligence Index v5.0.2 の個別の比較について説明します。パブリック AA リファレンスには、カスタム ドメインの重みが入力されません。感度パネル内の 8 つの一致するモデルエフォート ラベルで 4 つの軸の組み合わせを比較します。 [DATA.md](DATA.md)

<a name="guide-5"></a>

## 🛠 v2.0.3 を再現します

Node.js 24 と pnpm 10.30.3 を使います。HTML にはデータとアプリが含まれます。ウェブ版、オフライン版、書き出した SVG は閲覧端末にインストールされたフォントだけを使います。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

`dist/llm-pareto-frontier.html`を直接開きます。このサイトは、別個の GPT ページとグローバル HTML ページを構築します。単一のオフライン ファイルはローカル ハッシュ ナビゲーションを使用します。テストには、キャリブレーション、重み付け、コスト、優位性、および予算の選択の独立した再計算が含まれます。レポートには「docs/audit.json」が書き込まれます。新しいデータカットの場合は、Python 3.10 以降を使用して収集および確認の手順に従います。ライブ ソースは公開後に変更される可能性があります。 [CONTRIBUTING.md](CONTRIBUTING.md)

[貢献](CONTRIBUTING.md) · [MIT ソフトウェア ライセンス](LICENSE) · [リリース ノート](CHANGELOG.md)
