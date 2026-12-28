<script setup lang="ts">
import Disclosure from './Disclosure.vue'
import { computed, ref, defineAsyncComponent } from 'vue'
import { ElButton, ElInput } from 'element-plus'
import { storeToRefs } from 'pinia'
import { aaTitle, aaRef, aaDate, aaPoints, aaSource } from '../aa.js'
import { fields, unique } from '../state.js'
import { sensitivity, ratioCost } from '../engine.js'
import { extra, reviews } from './data'
import sourceCheck from '../../docs/source-check.json'
import { save } from './io.js'
import { details } from './evidence.js'
import { useSession, pinia } from './session'
import { translate as t } from './language'
import Grid from './Grid.vue'
const RadarChart = defineAsyncComponent(() => import('../charts/RadarChart.vue'))
const Heatmap = defineAsyncComponent(() => import('../charts/Heatmap.vue'))
const SensitivityChart = defineAsyncComponent(() => import('../charts/SensitivityChart.vue'))
defineProps<{ review: boolean }>()
defineEmits<{ close: [] }>()
const store = useSession(pinia)
const { view: v, state: s, ev, rows, selected } = storeToRefs(store)
const query = ref('')
const fmt = (x: number, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : '—')
const pct = (x: number) => (Number.isFinite(x) ? fmt(x * 100, 1) + '%' : '—')
const fraction = (obj: Record<string, number>) =>
  Object.entries(obj)
    .map(([k, x]) => t((fields as any)[k] || k) + ' ' + pct(x))
    .join(' · ') || '—'
const cost = (p: any, usd = v.value.usd) =>
  p.cost ? (usd ? '$' + fmt(p.cost, 3) : fmt(p.cost, 3) + '×') : t('未计入')
const success = (r: any) =>
  r.success == null
    ? t('未知')
    : r.success === 0
      ? t('无成功样本')
      : r.success + '/' + r.n * r.repeats + ' · ' + pct(r.success / (r.n * r.repeats))
const ranked = computed(() =>
  v.value.eligible.map((p: any, j: number) => {
    const prev = v.value.front.filter((q: any) => q.cost < p.cost).at(-1)
    const alt = v.value.front.find(
      (q: any) => q.cost <= p.cost && q.score >= p.score && (q.cost < p.cost || q.score > p.score),
    )
    return [
      p.id,
      j + 1,
      fmt(p.score),
      cost(p),
      p.grade,
      v.value.front.includes(p) ? '◆ ' + t('前沿') : '—',
      prev ? fmt((p.score - prev.score) / (p.cost - prev.cost)) : '—',
      alt?.id,
      pct(p.aCoverage),
      pct(p.cCoverage),
    ]
  }),
)
const comparison = computed(() =>
  (s.value.paired ? store.views : [v.value]).flatMap((view: any, i: number) =>
    view.eligible
      .filter((p: any) => selected.value.has(p.id))
      .map((p: any) => [
        p.id,
        (s.value.paired ? t(i ? '全球模型' : 'GPT 系列') + ' · ' : '') + t(view.c.bench),
        fmt(p.score),
        cost(p, view.usd),
        p.grade + ' · ' + t(view.front.includes(p) ? '前沿' : '被支配'),
        fraction(p.aw),
        fraction(p.cw),
        view.subset
          .filter((r: any) => r.id === p.id)
          .map((r: any) => ({ ...r, info: fmt(r.minutes) + ' min · ' + success(r) })),
      ]),
  ),
)
const audit = computed(() =>
  v.value.points.map((p: any) => [
    p.id,
    p.grade,
    ...[p.aw, p.cw, p.aOrg, p.cOrg].map(fraction),
    fmt(p.aHHI) + ' / ' + fmt(p.aEffective),
    fmt(p.cHHI) + ' / ' + fmt(p.cEffective),
    p.reasons.map(t).join(' / '),
  ]),
)
const caps = computed(() =>
  v.value.points
    .filter((p: any) => Number.isFinite(p.score))
    .sort((a: any, b: any) => b.score - a.score)
    .map((p: any) => [p.id, fmt(p.score), cost(p), [v.value.subset.find((r: any) => r.id === p.id)]]),
)
const radar = computed(() =>
  ev.value.points
    .filter((p: any) => (selected.value.size ? selected.value.has(p.id) : p.cost && p.score != null))
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, selected.value.size || 4),
)
const hist = computed(() =>
  unique(rows.value.map((r) => r.bench)).map((b) => {
    const xs = rows.value
      .filter((r) => r.bench === b && r.usd > 0 && r.effort !== 'ultra')
      .map((r) => r.usd)
      .sort((a, b) => a - b)
    return [
      b,
      xs.length,
      ...[0, 0.25, 0.5, 0.75, 1].map((k) => fmt(xs[Math.floor((xs.length - 1) * k)], 4)),
      fmt(Math.log1p(xs.at(-1))),
    ]
  }),
)
const cal = computed(() =>
  ev.value.calibration.map((x: any) => [
    x.org,
    x.bench,
    x.n,
    x.anchors,
    fmt(x.mae),
    pct(x.ceiling),
    pct(x.floor),
    fmt(x.effortRange),
    fmt(x.noise),
    fmt(x.quality),
    x.mode,
  ]),
)
const stress = computed<any>(() => sensitivity(rows.value, s.value.w, 1, aaPoints(s.value.w) as any))
const scenarios = computed(() => {
  const x = stress.value
  return [x.baseline, ...x.removed, ...x.combinations, ...x.endpoints, ...x.perturbations]
})
const results = computed(() =>
  scenarios.value.map((x) => [
    x.name,
    x.available == null ? x.n : x.available + ' / ' + x.total,
    pct(x.coverage),
    x.common,
    ...[x.spearman, x.kendall, x.costSpearman, x.costKendall, x.jaccard].map((n) => fmt(n, 3)),
    ...[x.best, x.knees, x.front, x.ranking].map((a) => a.join(' / ') || '—'),
  ]),
)
const hhi = computed(() =>
  ['ability', 'cost'].flatMap((k) =>
    stress.value.concentration[k].map((x: any) => [
      k,
      x.org,
      pct(x.min),
      pct(x.avg),
      pct(x.max),
      fmt(stress.value.concentration[k[0] + 'HHI']),
      fmt(stress.value.concentration[k[0] + 'Effective']),
    ]),
  ),
)
const titles = [
  '模型 / 档位',
  '基准',
  '来源',
  '原分 / 满分',
  '题量 × 轮',
  '成功',
  '$/题',
  '$/成功',
  '分钟/题',
  '工具',
  '版本',
  '日期',
  '口径',
]
const raw = (list: any[]) =>
  list.map((r) => [
    r.id,
    r.bench,
    [r],
    fmt(r.raw) + ' / ' + (r.max ?? '—'),
    (r.n ?? '—') + ' × ' + (r.repeats ?? '—'),
    success(r),
    fmt(r.usd, 5),
    r.success === 0 ? t('无成功样本') : ratioCost(r) != null ? fmt(ratioCost(r)!, 4) : t('未知'),
    fmt(r.minutes),
    r.tool,
    r.version,
    r.date,
    r.notes,
  ])
const sources = computed(() =>
  reviews
    .filter((r) =>
      Object.values(r).some((v) => t(String(v)).toLowerCase().includes(query.value.toLowerCase())),
    )
    .map((r) => [[r], r.access, r.ability, r.cost, r.decision, r.date]),
)
</script>
<template>
  <Transition
    name="analysis-panel"
    @before-leave="(el) => el.setAttribute('inert', '')"
    @before-enter="(el) => el.removeAttribute('inert')"
  >
    <section v-if="review" id="review" class="sheet" tabindex="-1">
      <ElButton @click="$emit('close')">{{ t('关闭') }} ×</ElButton>
      <h2>
        {{ t('来源审阅') }} · {{ reviews.length }}
        <ElButton
          id="source-check"
          @click="save('source-check.json', JSON.stringify(sourceCheck, null, 2))"
          >{{ t('来源') }} · {{ sourceCheck.checkedAt.slice(0, 10) }} UTC ↓ JSON</ElButton
        >
      </h2>
      <p>
        2026-12-15 – 2026-12-27 ·
        {{
          t(
            '只采纳独立第三方实测或公开投票。排除厂商自报和执行方不明的数据。切到综合排名可调整各项权重。',
          )
        }}
      </p>
      <p>
        {{
          t(
            '逐项核查能力与任务费用。原页表示查看了发布页面，不代表所有执行记录均已公开。部分或受阻的项目保留待核说明。',
          )
        }}
      </p>
      <label
        >{{ t('查找来源') }}
        <ElInput
          clearable
          :aria-label="t('查找来源')"
          id="review-query"
          v-model="query"
          type="search"
          :placeholder="t('例如 Agent')"
      /></label>
      <Grid
        :titles="['项目与原始链接', '访问情况', '能力证据', '费用证据', '采用方式与缺口', '采集日']"
        :data="sources"
      />
    </section>
  </Transition>
  <Transition
    name="analysis-panel"
    @before-leave="(el) => el.setAttribute('inert', '')"
    @before-enter="(el) => el.removeAttribute('inert')"
  >
    <section v-if="v.aa" id="aa-note" class="sheet">
      <h2>
        <a :href="aaSource">{{ aaTitle }} · {{ aaDate }} ↗</a>
      </h2>
      <a href="https://artificialanalysis.ai/models/comparisons/">{{ t('9 项评测说明 ↗') }}</a>
      <p>
        {{
          t(
            '选取四款 GPT 的 max、Sol 其他四档和四款其他厂商模型作对照。原指数不能拆成自定义领域分。费用是 AA 任务组合的加权均费，时间是推理估算，均非完整账单或墙钟时间。下方四组合审计以 Sol medium 为 1×。如无点，请检查 AA 机构、题库、折算费用及探索开关。',
          )
        }}
      </p>
      <Grid
        :titles="['模型及原生档位', aaTitle, 'Cost per Task (USD)', 'Time per Task (Minutes)']"
        :data="
          aaRef.map((r) => [
            [{ ...r, name: r.id }],
            r.score,
            '$' + fmt(Number(r.usd)),
            fmt(Number(r.minutes), 1),
          ])
        "
      />
    </section>
  </Transition>
  <Disclosure
    v-if="!v.aa && v.c.bench !== '综合' && caps.length && caps.some((x: any) => x[2] === t('未计入'))"
  >
    <template #summary>{{ t('能力记录') }} {{ caps.length }} {{ t('项，含缺可比费用的配置') }}</template>
    <Grid :titles="['配置', '单榜得分', '成本坐标', '来源']" :data="caps" />
  </Disclosure>
  <section id="selection" class="sheet">
    <h2>
      {{ t('对比') }} · {{ new Set(comparison.map((row: any[]) => row[0])).size }} / {{ selected.size }}
      <ElButton v-if="selected.size" @click="selected.clear()">{{ t('清空') }}</ElButton>
    </h2>
    <Grid
      v-if="comparison.length"
      choose
      :titles="['配置', '基准', '得分', '成本', '状态', '能力权重', '成本权重', '来源及耗时']"
      :data="comparison"
    />
    <p v-else>{{ t('选择名称加入对比。') }}</p>
  </section>
  <div id="more" class="sheet">
    <Disclosure id="rank">
      <template #summary>
        {{ v.aa ? aaTitle + ' · ' + aaDate + ' · ' : '' }}{{ t('排名、边际收益与更优替代') }}
      </template>
      <p>{{ t('边际收益按相对前一个更便宜前沿点的分差除以成本增量计算。选择名称加入对比。') }}</p>
      <Grid
        choose
        :titles="[
          '配置',
          '#',
          '分数',
          '成本',
          '级别',
          '状态',
          '分 / 成本增量',
          '支配它的配置',
          '能力覆盖',
          '成本覆盖',
        ]"
        :data="ranked"
      />
    </Disclosure>
    <Disclosure id="audit">
      <template #summary>{{ t('有效权重与约束审计') }}</template>
      <Grid
        :titles="[
          '配置',
          '等级',
          '能力题库',
          '费用题库',
          '能力机构',
          '费用机构',
          '能力 HHI / 有效数',
          '费用 HHI / 有效数',
          '未达标原因',
        ]"
        :data="audit"
      />
    </Disclosure>
    <Disclosure id="radar">
      <template #summary>{{ t('能力雷达与每题费用分布') }}</template>
      <p>
        {{
          t(
            '综合校准后的可用领域，默认前四，选点后显示所选配置。缺项不画轴线。费用按各榜原始美元统计，分位取下整。',
          )
        }}
      </p>
      <div class="radars">
        <RadarChart v-for="p in radar" :key="p.id" :point="p" :fields="fields" :t="t" />
      </div>
      <Grid
        :titles="['任务', '样本', '最低', 'P25', 'P50', 'P75', '最高', 'log(1+最高)']"
        :data="hist"
      />
    </Disclosure>
    <Disclosure id="heat">
      <template #summary>{{ t('跨榜热力图与证据覆盖矩阵') }}</template>
      <p>{{ t('各格为单榜原分 / 每题美元。— 表示缺测。不同列不能直接相减。') }}</p>
      <Heatmap :rows="rows" :t="t" @pick="store.pick" />
    </Disclosure>
    <Disclosure id="cal">
      <template #summary>{{ t('校准、噪声与饱和检查') }}</template>
      <p>
        {{ t('Sol 五档均为 23/23、231/231。功能通过率剔除，仅比较代码质量。') }}
      </p>
      <Grid
        :titles="[
          '机构',
          '题库',
          '样本',
          '共同',
          '留一 MAE',
          '≥98',
          '≤2',
          '平均档间极差',
          '噪声 SE',
          '质量系数',
          '状态',
        ]"
        :data="cal"
      />
    </Disclosure>
    <Disclosure id="sens">
      <template #summary>{{ t('逐机构剔除、AA 四组合与权重扰动') }}</template>
      <div id="sensitivity">
        <p>
          {{
            t(
              '以综合探索 1× 为固定审计预算，不套用候选筛选。ρ、τ 与 Jaccard 仅用共同样本，缺数据记 —。移除行以机构名标记。四组合对照使用 Artificial Analysis Intelligence Index v5.0.2（2026-12-15）。覆盖按两套配置并集统计，排名和推荐限双方均有坐标的同名同档配置。不同运行环境仅作敏感性分析。',
            )
          }}
        </p>
        <SensitivityChart :list="scenarios" :t="t" />
        <Grid
          :titles="[
            '方案',
            '配置',
            '覆盖率',
            '共同',
            '能力 ρ',
            '能力 τ',
            '成本 ρ',
            '成本 τ',
            '前沿 J',
            '预算推荐',
            '拐点',
            '前沿',
            '完整名次',
          ]"
          :data="results"
        />
        <Grid :titles="['轴', '机构', '最低', '平均', '最高', '平均 HHI', '平均有效数']" :data="hhi" />
      </div>
    </Disclosure>
    <Disclosure id="raw">
      <template #summary>
        {{ t('原始统计与来源') }} · {{ rows.length }} + {{ extra.length }} {{ t('条隔离记录') }}
      </template>
      <div id="rawdata">
        <p>{{ t('仅发布统计结果。费用细项未列出的均未知，版本、评测方与工具见表。') }}</p>
        <Grid :titles="titles" :data="raw(rows)" />
        <h3>{{ t('隔离记录') }}</h3>
        <Grid :titles="titles" :data="raw(extra)" />
      </div>
    </Disclosure>
    <Disclosure id="special" :open="s.ultra">
      <template #summary>{{ t('ultra 与 max · 独立小样本核查') }}</template>
      <h3>{{ t('ultra · 仅四题，完整费用未知') }}</h3>
      <p>
        {{
          t(
            'Codex Radar OAuth 单题墙钟均值。子代理实际数量、单独费用与覆盖范围均未知，排除失败与评审，不能据此比较完整开销。Luna 无 ultra 记录。',
          )
        }}
      </p>
      <Grid
        :titles="titles"
        :data="raw(rows.filter((r) => r.bench === 'Radar 4' && ['ultra', 'max'].includes(r.effort)))"
      />
      <Grid
        :titles="['配置', '基准', '原分 / 满分', 'USD', 's', '日期', '来源']"
        :data="
          details.radar.rows
            .filter((r) => ['ultra', 'max'].includes(r.effort))
            .map((r) => [
              r.id,
              r.task,
              String(r.raw) + ' / ' + r.max,
              r.usd,
              r.seconds,
              r.startedAt,
              [{ org: details.radar.org, url: details.radar.url }],
            ])
        "
      />
    </Disclosure>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .analysis-panel-enter-active,
  .analysis-panel-leave-active {
    transition: opacity 180ms ease;
  }
  .analysis-panel-enter-from,
  .analysis-panel-leave-to {
    opacity: 0;
    pointer-events: none;
  }
}
</style>
