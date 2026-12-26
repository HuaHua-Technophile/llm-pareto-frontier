![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="llm-pareto-frontier"></a>📈 LLM Pareto Frontier</h1>

<div align="center">
  <a href="#guide-2"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-3"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-5"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 [简体中文](README.zh-CN.md) · [English](README.md) · [Español](README.es.md) · **Português** · [Français](README.fr.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 Demonstração](https://pareto.hua31.com/pt/?lang=pt) · [Modelos globais](https://pareto.hua31.com/pt/global.html?lang=pt) · [⬇ HTML offline](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [Fontes](https://pareto.hua31.com/pt/?lang=pt#sources)<br>**v2.0.3** · [HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=pt)<br>[Modelos](https://pareto.hua31.com/pt/models/) · [Fornecedores](https://pareto.hua31.com/pt/providers/) · [Testes](https://pareto.hua31.com/pt/benchmarks/) · [Comparar](https://pareto.hua31.com/pt/compare/) · [Metodologia](https://pareto.hua31.com/pt/methodology/) · [Relatórios](https://pareto.hua31.com/pt/reports/)

</div>

<div align="center">

Pesquise na classificação e selecione várias configurações para comparar. No celular, use dois dedos para ampliar o gráfico. O relatório usa um orçamento fixo de 1×. Alterações no orçamento afetam apenas sua análise.

</div>

<div align="center">

Qual modelo e esforço de raciocínio se adequam à sua carga de trabalho e orçamento? Esta comparação interativa de modelos de IA traça pontuações de benchmark LLM em relação ao custo por tarefa. Compare as configurações de GPT em um gráfico e os modelos internacionais em outro. O site e o arquivo offline suportam sete idiomas.

</div>

<div align="center">

[![GPT · 简体中文](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

Instantâneo de 15 de dezembro de 2026. Nenhuma configuração se qualifica para a fronteira formal. As páginas GPT e globais começam com o benchmark composto e o custo relativo. Cada página mostra um gráfico. O filtro de várias fontes inicialmente retém apenas configurações de GPT neste instantâneo. Use a opção de fonte única da página global para ver outros provedores. A página offline é executada localmente em um navegador moderno.

## ✨ Novo na v1.1

[Artificial Analysis](https://pareto.hua31.com/pt/?lang=pt#aa) · [50 análises de fontes](https://pareto.hua31.com/pt/?lang=pt#sources)

O aplicativo inclui 363 observações em 18 conjuntos de tarefas, 25 resultados em quarentena e uma comparação separada de 12 configurações de Artificial Analysis publicadas. Das 94 configurações comuns, 56 possuem coordenadas exploratórias. Por padrão, 20 se qualificam para a visualização de múltiplas fontes. Desmarque o filtro multifonte para inspecionar o resto. Os resultados de uma única fonte podem exagerar o valor aparente quando outras tarefas estão faltando.

<a name="guide-2"></a>

## 🎯 Como escolher um modelo

1. Selecione Radar 4 com um orçamento de 1×. A referência é GPT-6.2 Sol medium nessas quatro tarefas. Mude para o VB v4 para inspecionar o desempenho da codificação em relação à sua própria referência.
2. Na barra de ferramentas superior selecione Codificação. Isso exige 70% de codificação e 30% de trabalho do agente. Um modelo com apenas evidências de codificação cobre 70% da solicitação. Qualquer pontuação baseada nesse subconjunto é exploratória.
3. Escolha Índice composto em qualquer gráfico para evidências entre suítes. Para a predefinição 70/30, Sol e Terra têm engenharia de software e evidências de agentes. A combinação de custos pode seguir a capacidade ou utilizar insumos independentes. Desative uma fonte para reajustar a calibração. Limpe um eixo para suspendê-lo. Os filtros de modelo comuns afetam apenas o conjunto de candidatos.
4. Verifique a contagem de tarefas, as ações efetivas e as evidências faltantes antes de aceitar um resultado orçamentário. Salve seus pesos ou use as configurações de compartilhamento para reproduzir a visualização com o mesmo instantâneo.

<a name="guide-3"></a>

## 📊 O que os eixos medem

Os benchmarks únicos mantêm suas pontuações nativas de 0 a 100. Para comparações qualificadas entre avaliadores, mapeamos as pontuações para percentis intermediários em um conjunto de configurações compartilhado. Dentro de cada domínio, os pesos do avaliador e do benchmark determinam a pontuação do domínio. O índice de capacidade é a média ponderada das pontuações dos domínios. Não pode prever uma taxa de sucesso.

Para cada conjunto de tarefas, `R = média em dólares por tarefa / referência média em dólares por tarefa`. Combinamos razões positivas como `exp(Σ w ln R / Σ w)`. As suítes sem referência mantêm sua própria escala em dólares. O custo por sucesso requer contagens reais de sucesso e inclui tentativas fracassadas dentro do escopo relatado. Nenhuma conversão de dólares entre suítes é assumida.

Um ponto domina outro quando custa o mesmo ou menos e tem pontuação igual ou superior, com melhoria estrita em pelo menos um dos critérios. Empates exatos são mantidos. Após normalizar o logaritmo do custo e a pontuação para o intervalo [0, 1], o ponto de joelho é o que fica mais acima da reta entre os extremos. Os extremos e os pesos das tarefas podem mudar essa escolha.

A admissão formal requer cobertura completa selecionada, medidas verificadas, no máximo 25% de peso de capacidade por avaliador, no máximo 10% por banco de questões e duas fontes de custos independentes, entre outras portas de qualidade. Leia a auditoria de sensibilidade para exclusões de fontes, concentração, escolhas orçamentárias e comparações de classificação. [METHOD.md](METHOD.md) · [audit.json](docs/audit.json)

## 📚 Dados e limites

- As tarefas visuais e de codificação cobrem a qualidade do código VulcanBench Frontier v4 e a rodada de quatro tarefas do Codex Radar. A comparação combinada atual utiliza 10 configurações comuns em cinco conselhos independentes. Cada tarefa mantém seu próprio ambiente de execução. As cobranças de subagentes desconhecidas limitam-se a uma pequena comparação separada. [core](data/core.md)
- [LiveBench 2.0 × 7](data/global.md) · USD
- Bug Hunt Bench, Agents' Last Exam e AI BENCHY adicionam evidências de codificação, agente e tarefas mistas. Vals AI contribui com seis visualizações de tarefas independentes de um editor. [bughunt](data/bughunt.md) · [ale](data/ale.md) · [reason](data/reason.md) · [vals](data/vals.md)
- As permissões de origem explicam a comparação separada do Índice de Inteligência de Artificial Analysis v5.0.2. A referência pública de AA não insere pesos de domínio personalizados. Compare combinações de quatro eixos em oito rótulos de esforço de modelo correspondentes no painel de sensibilidade. [DATA.md](DATA.md)

<a name="guide-5"></a>

## 🛠 Reproduzir v2.0.3

Use Node.js 24 e pnpm 10.30.3. O HTML inclui os dados e o aplicativo. O site, a versão offline e os SVG exportados usam apenas as fontes instaladas no dispositivo de visualização.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

Abra `dist/llm-pareto-frontier.html` diretamente. O site cria páginas GPT e HTML globais separadas. O único arquivo offline usa navegação hash local. Os testes incluem um recálculo independente de calibração, pesos, custos, dominância e escolhas orçamentárias. O relatório escreve `docs/audit.json`. Para um novo corte de dados, siga as etapas de coleta e revisão usando Python 3.10 ou posterior. As fontes ao vivo podem mudar após a publicação. [CONTRIBUTING.md](CONTRIBUTING.md)

[Contribuir](CONTRIBUTING.md) · [Licença de software MIT](LICENSE) · [Notas de lançamento](CHANGELOG.md)
