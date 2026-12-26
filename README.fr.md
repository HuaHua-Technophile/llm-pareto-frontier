![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="llm-pareto-frontier"></a>📈 LLM Pareto Frontier</h1>

<div align="center">
  <a href="#guide-2"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-3"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-5"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 [简体中文](README.zh-CN.md) · [English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · **Français** · [日本語](README.ja.md) · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 Démo en ligne](https://pareto.hua31.com/fr/?lang=fr) · [Modèles du monde entier](https://pareto.hua31.com/fr/global.html?lang=fr) · [⬇ HTML hors ligne](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [Sources](https://pareto.hua31.com/fr/?lang=fr#sources)<br>**v2.0.3** · [HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=fr)<br>[Modèles](https://pareto.hua31.com/fr/models/) · [Fournisseurs](https://pareto.hua31.com/fr/providers/) · [Tests](https://pareto.hua31.com/fr/benchmarks/) · [Comparer](https://pareto.hua31.com/fr/compare/) · [Méthodologie](https://pareto.hua31.com/fr/methodology/) · [Rapports](https://pareto.hua31.com/fr/reports/)

</div>

<div align="center">

Recherchez un modèle dans le classement et sélectionnez plusieurs configurations. Sur mobile, zoomez avec deux doigts. Le rapport publié utilise un budget fixe de 1×. Modifier le budget du graphique affecte uniquement votre analyse.

</div>

<div align="center">

Quel modèle et quel effort de raisonnement correspondent à votre charge de travail et à votre budget ? Cette comparaison interactive de modèles d'IA trace les scores de référence LLM par rapport au coût par tâche. Comparez les paramètres GPT sur un graphique et les modèles internationaux sur un autre. Le site Web et le fichier hors ligne prennent en charge sept langues.

</div>

<div align="center">

[![GPT · 简体中文](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

Instantané du 15 décembre 2026. Aucune configuration ne se qualifie pour la frontière formelle. Les pages GPT et globales commencent toutes deux par la référence composite et le coût relatif. Chaque page affiche un graphique. Le filtre multi-source conserve initialement uniquement les configurations GPT dans cet instantané. Utilisez l’option source unique de la page globale pour voir d’autres fournisseurs. La page hors ligne s'exécute localement dans un navigateur moderne.

## ✨ Nouveau dans la v1.1

[Artificial Analysis](https://pareto.hua31.com/fr/?lang=fr#aa) · [50 revues de sources](https://pareto.hua31.com/fr/?lang=fr#sources)

L'application comprend 363 observations réparties sur 18 suites de tâches, 25 résultats mis en quarantaine et une comparaison distincte de 12 configurations d'analyse artificielle publiées. Sur 94 configurations ordinaires, 56 ont des coordonnées exploratoires. Par défaut, 20 sont éligibles à la vue multi-sources. Décochez le filtre multi-sources pour inspecter le reste. Les résultats provenant d’une source unique peuvent exagérer la valeur apparente lorsque d’autres tâches manquent.

<a name="guide-2"></a>

## 🎯 Choisir un modèle

1. Sélectionnez Radar 4 avec un budget 1×. La référence est GPT-6.2 Sol medium sur ces quatre tâches. Passez à VB v4 pour inspecter les performances de codage par rapport à sa propre référence.
2. Dans la barre d'outils supérieure, sélectionnez Codage. Cela nécessite 70 % de codage et 30 % de travail d'agent. Un modèle avec uniquement des preuves de codage couvre 70 % de la demande. Tout score basé sur ce sous-ensemble est exploratoire.
3. Choisissez Indice composite dans l'un ou l'autre des graphiques pour les preuves inter-suites. Pour le préréglage 70/30, Sol et Terra disposent à la fois de preuves d'ingénierie logicielle et d'agent. La composition des coûts peut suivre la capacité ou utiliser des intrants indépendants. Désactivez une source pour réajuster l’étalonnage. Effacez un axe pour le suspendre. Les filtres de modèle ordinaires affectent uniquement l'ensemble de candidats.
4. Vérifiez le nombre de tâches, les partages effectifs et les preuves manquantes avant d'accepter un résultat budgétaire. Enregistrez vos poids ou utilisez les paramètres de partage pour reproduire la vue avec le même instantané.

<a name="guide-3"></a>

## 📊 Ce que mesurent les axes

Les benchmarks uniques conservent leurs scores natifs de 0 à 100. Pour les comparaisons croisées éligibles, nous mappons les scores aux centiles de rang intermédiaire sur un ensemble de configuration partagé. Au sein de chaque domaine, les poids de l'évaluateur et de référence déterminent le score du domaine. L'indice de capacité est la moyenne pondérée des scores du domaine. Il ne peut pas prédire un taux de réussite.

Pour chaque suite de tâches, « R = moyenne USD par tâche / référence moyenne USD par tâche ». Nous combinons les ratios positifs comme `exp(Σ w ln R / Σ w)`. Les suites dépourvues de référence conservent leur propre échelle en USD. Le coût par réussite nécessite le nombre de réussites réelles et inclut les tentatives échouées dans la portée signalée. Aucune conversion monétaire entre suites n’est supposée.

Un point en domine un autre si son coût est inférieur ou égal et son score supérieur ou égal, avec au moins une inégalité stricte. Les ex æquo sont conservés. Après normalisation du logarithme du coût et du score sur [0, 1], le coude est le point qui dépasse le plus la droite reliant les extrémités. Le choix dépend des extrémités et de la pondération des tâches.

L'admission formelle nécessite une couverture complète sélectionnée, des mesures vérifiées, un poids de capacité d'au plus 25 % par évaluateur, un maximum de 10 % par banque de questions et deux sources de coûts indépendantes, entre autres critères de qualité. Lisez l’audit de sensibilité pour les exclusions de sources, la concentration, les choix budgétaires et les comparaisons de classement. [METHOD.md](METHOD.md) · [audit.json](docs/audit.json)

## 📚 Données et limites

- Les tâches de codage et visuelles couvrent la qualité du code VulcanBench Frontier v4 et le cycle de quatre tâches de Codex Radar. La comparaison combinée actuelle utilise 10 paramètres communs sur cinq cartes indépendantes. Chaque tâche conserve son propre environnement d'exécution. Les frais de sous-agent inconnus limitent ultra à une petite comparaison séparée. [core](data/core.md)
- [LiveBench 2.0 × 7](data/global.md) · USD
- Bug Hunt Bench, Agents' Last Exam et AI BENCHY ajoutent des preuves de codage, d'agent et de tâches mixtes. Vals AI propose six vues de tâches indépendantes d'un seul éditeur. [bughunt](data/bughunt.md) · [ale](data/ale.md) · [reason](data/reason.md) · [vals](data/vals.md)
- Les autorisations source expliquent la comparaison distincte de l'Artificial Analysis Intelligence Index v5.0.2. La référence AA publique ne saisit pas de pondérations de domaine personnalisées. Comparez les combinaisons de quatre axes sur huit étiquettes modèle-effort correspondantes dans le panneau de sensibilité. [DATA.md](DATA.md)

<a name="guide-5"></a>

## 🛠 Reproduire v2.0.3

Utilisez Node.js 24 et pnpm 10.30.3. Le fichier HTML contient les données et l’application. Le site, la version hors ligne et les SVG exportés utilisent uniquement les polices installées sur l’appareil de lecture.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

Ouvrez directement `dist/llm-pareto-frontier.html`. Le site crée des pages GPT et HTML globales distinctes. Le fichier hors ligne unique utilise la navigation par hachage local. Les tests incluent un recalcul indépendant du calibrage, des poids, des coûts, de la dominance et des choix budgétaires. Le rapport écrit « docs/audit.json ». Pour une nouvelle coupe de données, suivez les étapes de collecte et de révision à l'aide de Python 3.10 ou version ultérieure. Les sources en direct peuvent changer après la publication. [CONTRIBUTING.md](CONTRIBUTING.md)

[Contribuer](CONTRIBUTING.md) · [Licence du logiciel MIT](LICENSE) · [Notes de version](CHANGELOG.md)
