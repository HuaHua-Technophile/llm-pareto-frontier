export const languages = {
  zh: '简体中文',
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  ja: '日本語',
  ru: 'Русский',
}
export const sections = [
  'models',
  'providers',
  'benchmarks',
  'compare',
  'methodology',
  'reports',
] as const
export type Language = keyof typeof languages
export type Section = (typeof sections)[number]
export const locale = (lang: Language) => (lang === 'zh' ? 'zh-CN' : lang)
export const prefix = (lang: Language) => (lang === 'zh' ? '' : lang + '/')
export const origin = 'https://pareto.hua31.com/'
export const repo = 'https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/'
const keys = [
  'gpt',
  'global',
  ...sections,
  'configs',
  'source',
  'scope',
  'score',
  'cost',
  'coverage',
  'grade',
  'front',
  'knee',
  'best',
  'formal',
  'removed',
  'domain',
  'updated',
  'weight',
  'sample',
  'effort',
  'notes',
  'default',
  'eligible',
  'sourceCount',
  'estimates',
  'read',
  'related',
] as const
const labels = {
  zh: 'GPT 系列|全球模型|模型|厂商|评测基准|模型对比|计算方法|评测报告|配置数|来源|任务|能力指数|相对成本|覆盖率|等级|探索前沿|拐点|预算内最优|正式入选|移除来源|领域|快照|权重|样本量|思考强度|评测说明|默认权重|双轴多源|评测机构|含估算|数据与授权|相关页面',
  en: 'GPT series|Global models|Models|Providers|Benchmarks|Compare models|Methodology|Reports|Configurations|Sources|Task|Capability|Relative cost|Coverage|Grade|Exploratory frontier|Knee|Best in budget|Formal entries|Source removed|Domain|Snapshot|Weight|Sample size|Effort|Evaluation notes|Default weights|Multi-source on both axes|Evaluators|Includes estimates|Data and rights|Related pages',
  es: 'Serie GPT|Modelos globales|Modelos|Proveedores|Pruebas|Comparar modelos|Metodología|Informes|Configuraciones|Fuentes|Tarea|Capacidad|Coste relativo|Cobertura|Grado|Frontera exploratoria|Codo|Mejor dentro del presupuesto|Admisiones formales|Fuente retirada|Área|Fecha de corte|Peso|Muestra|Esfuerzo|Notas de evaluación|Pesos iniciales|Varias fuentes en ambos ejes|Evaluadores|Incluye estimaciones|Datos y derechos|Páginas relacionadas',
  pt: 'Série GPT|Modelos globais|Modelos|Fornecedores|Testes|Comparar modelos|Metodologia|Relatórios|Configurações|Fontes|Tarefa|Capacidade|Custo relativo|Cobertura|Grau|Fronteira exploratória|Cotovelo|Melhor no orçamento|Entradas formais|Fonte removida|Área|Data de corte|Peso|Amostra|Esforço|Notas da avaliação|Pesos padrão|Múltiplas fontes nos dois eixos|Avaliadores|Inclui estimativas|Dados e direitos|Páginas relacionadas',
  fr: 'Série GPT|Modèles mondiaux|Modèles|Fournisseurs|Tests|Comparer les modèles|Méthodologie|Rapports|Configurations|Sources|Tâche|Capacité|Coût relatif|Couverture|Niveau|Frontière exploratoire|Coude|Meilleur choix selon le budget|Admissions formelles|Source retirée|Domaine|Instantané|Poids|Échantillon|Effort|Notes d’évaluation|Poids par défaut|Plusieurs sources sur chaque axe|Évaluateurs|Estimations incluses|Données et droits|Pages connexes',
  ja: 'GPT シリーズ|世界のモデル|モデル|提供元|ベンチマーク|モデル比較|計算方法|評価レポート|設定数|出典|タスク|能力指数|相対コスト|カバー率|等級|探索フロンティア|屈曲点|予算内の最適解|正式採用|除外した出典|分野|集計日|重み|標本数|推論強度|評価の注意点|初期の重み|両軸に複数の評価機関|評価機関|推定を含む|データと権利|関連ページ',
  ru: 'Серия GPT|Мировые модели|Модели|Поставщики|Тесты|Сравнение моделей|Методика|Отчёты|Конфигурации|Источники|Задача|Способность|Относительные затраты|Охват|Класс|Поисковый фронт|Точка перегиба|Выбор в рамках бюджета|Формальный отбор|Исключённый источник|Область|Снимок|Вес|Размер выборки|Усилие|Примечания к оценке|Начальные веса|Несколько источников по обеим осям|Оценщики|Включая оценки затрат|Данные и права|См. также',
}
const prose = {
  zh: [
    '按任务比较大模型的能力和成本。选择评测来源，调整任务权重，查看预算内得分最高的配置。',
    '同一模型在不同工具或评测环境下的记录分开计算。样本量取自各项评测，缺失值用横线（—）表示。',
    '默认对比要求能力和成本各有至少两家评测机构提供数据。覆盖率分别按两轴有数据的任务权重计算。只有 A、B 级能进入正式前沿。',
    '同一评测内，每次尝试的平均费用除以 GPT-6.2 Sol medium 的对应费用，得到成本比。综合成本取加权几何平均值。单榜沿用百分制，多榜按共同配置校准为百分位。',
    '成本从低到高排列，保留能力新高及重合的前沿点。拐点取归一化能力与归一化对数成本之差最大的正值对应点。预算包含上限，同分时优先选成本低的配置。',
    '逐家移除评测机构，重新校准并计算预算内最优配置和拐点。横线（—）表示没有符合条件的结果。',
  ],
  en: [
    'Compare capability and cost by task. Select evaluators and adjust task weights to find the highest score within budget.',
    'Tools and test environments stay separate. Sample sizes come from individual tests. A dash indicates a missing value.',
    'The default comparison requires at least two evaluators per axis. Coverage is the share of task weights with evidence on each axis. Only grades A and B qualify for the formal frontier.',
    'Divide mean cost per attempt by the cost for GPT-6.2 Sol medium on the same test. Combine ratios with a weighted geometric mean. A single test uses its 0–100 scale. Multiple tests use percentiles calibrated on shared configurations.',
    'In ascending cost order, keep record scores and identical frontier points. The knee maximizes the positive gap between normalized score and normalized log cost. The budget includes its upper limit. Lower cost breaks score ties.',
    'Remove one evaluator at a time and recalibrate to check the best choice and knee. A dash means no qualifying result.',
  ],
  es: [
    'Compara capacidad y coste por tarea. Elige evaluadores y ajusta los pesos para encontrar la mayor puntuación dentro del presupuesto.',
    'Cada herramienta y entorno se evalúa por separado. La muestra corresponde a cada prueba. Un guion indica un dato ausente.',
    'La comparación inicial requiere dos evaluadores como mínimo por eje. La cobertura es la fracción del peso de las tareas con datos por eje. Solo los grados A y B entran en la frontera formal.',
    'El coste medio por intento se divide por el de GPT-6.2 Sol medium en la misma prueba. Los cocientes se agregan con una media geométrica ponderada. Una prueba usa su escala de 0 a 100. Varias usan percentiles calibrados con configuraciones comunes.',
    'Por coste ascendente se conservan nuevos máximos y puntos idénticos de la frontera. El codo maximiza la diferencia positiva entre puntuación y logaritmo del coste, ambos normalizados. El límite del presupuesto es inclusivo. Gana el menor coste en caso de empate.',
    'Se retira un evaluador por vez y se recalibra para revisar el codo y la mejor opción. Un guion indica que no hay resultados válidos.',
  ],
  pt: [
    'Compare capacidade e custo por tarefa. Escolha avaliadores e ajuste os pesos para encontrar a maior pontuação dentro do orçamento.',
    'Ferramentas e ambientes são avaliados separadamente. A amostra vem de cada teste. Um traço indica um valor ausente.',
    'A comparação padrão exige pelo menos dois avaliadores por eixo. A cobertura é a fração do peso das tarefas com dados em cada eixo. Apenas os graus A e B entram na fronteira formal.',
    'O custo médio por tentativa é dividido pelo de GPT-6.2 Sol medium no mesmo teste. As razões são agregadas pela média geométrica ponderada. Um teste usa a escala de 0 a 100. Vários usam percentis calibrados com configurações comuns.',
    'Em ordem crescente de custo, ficam os recordes e os pontos idênticos da fronteira. O cotovelo maximiza a diferença positiva entre pontuação e logaritmo do custo, ambos normalizados. O orçamento inclui o limite superior. O menor custo desempata.',
    'Remova um avaliador por vez e recalibre para verificar o cotovelo e a melhor opção. Um traço indica que nenhum resultado se qualifica.',
  ],
  fr: [
    'Comparez capacité et coût par tâche. Choisissez les évaluateurs et ajustez les poids pour trouver le meilleur score dans votre budget.',
    'Les outils et environnements sont évalués séparément. La taille des échantillons dépend du test. Un tiret signale une valeur manquante.',
    'La comparaison par défaut exige au moins deux évaluateurs par axe. La couverture est la part du poids des tâches documentées sur chaque axe. Seuls les niveaux A et B accèdent à la frontière formelle.',
    'Le coût moyen par tentative est divisé par celui de GPT-6.2 Sol medium au même test. Les ratios sont agrégés par moyenne géométrique pondérée. Un test garde son échelle de 0 à 100. Plusieurs utilisent des centiles étalonnés sur les configurations communes.',
    'Par coût croissant, on garde les records et les points identiques de la frontière. Le coude maximise la différence positive entre score et logarithme du coût, tous deux normalisés. Le plafond du budget est inclus. Le moindre coût départage les ex æquo.',
    'Chaque évaluateur est retiré à tour de rôle avant un nouvel étalonnage pour vérifier le coude et le meilleur choix. Un tiret indique l’absence de résultat admissible.',
  ],
  ja: [
    'タスクごとにモデルの能力とコストを比較します。評価機関を選び、重みを調整して予算内の最高得点を確認できます。',
    'ツールや評価環境が異なる記録は別々に計算します。標本数は各テストの値です。欠測値は横線で示します。',
    '初期設定では各軸に少なくとも二つの評価機関が必要です。カバー率は各軸でデータのあるタスクの重みの割合です。正式なフロンティアには等級 A と B のみを採用します。',
    '試行あたりの平均費用を同じテストの GPT-6.2 Sol medium の費用で割り、比率の加重幾何平均を求めます。単一テストは100点満点で、複数のテストは共通の設定で校正した百分位で示します。',
    '低コスト順に最高得点を更新した点とフロンティアの重複点を残します。正規化した得点と対数コストの差が正で最大となる点が屈曲点です。予算の上限を含み、同点なら低コストを優先します。',
    '評価機関を一つずつ除いて再校正し、最適解と屈曲点を確認します。横線は該当する結果がないことを示します。',
  ],
  ru: [
    'Сравните способности и затраты по задачам. Выберите оценщиков и настройте веса для поиска лучшего результата в пределах бюджета.',
    'Инструменты и среды тестирования учитываются отдельно. Размер выборки относится к каждому тесту. Прочерк означает отсутствие данных.',
    'По умолчанию для каждой оси нужны минимум два оценщика. Охват показывает долю веса задач с данными по каждой оси. На формальный фронт допускаются только классы A и B.',
    'Среднюю стоимость попытки делят на показатель GPT-6.2 Sol medium в том же тесте. Для отношений берут взвешенное среднее геометрическое. Один тест использует шкалу от 0 до 100, несколько тестов используют процентили по общим конфигурациям.',
    'В порядке роста затрат сохраняются рекорды и совпадающие точки фронта. Точка перегиба соответствует максимальной положительной разности нормированных балла и логарифма затрат. Бюджет включает верхнюю границу. При равенстве баллов выбирается меньшая стоимость.',
    'Оценщиков исключают по одному и повторяют калибровку для проверки лучшего выбора и перегиба. Прочерк означает отсутствие подходящего результата.',
  ],
}
export function copy(lang: Language) {
  const values = labels[lang].split('|')
  if (keys.length !== values.length) throw Error('Missing translation ' + lang)
  return {
    ...(Object.fromEntries(keys.map((key, i) => [key, values[i]])) as Record<
      (typeof keys)[number],
      string
    >),
    prose: prose[lang],
  }
}
