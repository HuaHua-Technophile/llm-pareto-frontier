<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { gateLabel, gateNeed } from './gate-copy'
import { ElButton, ElCheckbox, ElSelect, ElOption } from 'element-plus'
import { ClipboardCheck, X } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { pinia, useSession } from './session'
import { inspectPoint } from '../eligibility.js'
import { matchesEvidence } from '../state.js'
import { translate as t, language } from './language'
import { observations, related } from './evidence.js'
import Disclosure from './Disclosure.vue'

const id = defineModel<string>({ required: true })
const { view: v, state: s, card: c, page } = storeToRefs(useSession(pinia))
const zh = computed(() => language.value === 'zh-CN')
const point = computed(() => v.value.points.find((p: any) => p.id === id.value))
const report = computed(() => (point.value ? inspectPoint(point.value, v.value, s.value.w) : null))
const tasks = computed(() => (v.value.aa ? [] : observations(id.value)))
const evidence = computed<any[]>(() => (v.value.aa ? [] : related(id.value)))
const rows = computed(() => v.value.subset.filter((r: any) => r.id === id.value))
const partial = computed(
  () => v.value.points.filter((p: any) => matchesEvidence(p, { missingOnly: true })).length,
)
const choices = computed(() => [
  ...v.value.eligible,
  ...v.value.points.filter((p: any) => !v.value.eligible.includes(p)),
])
const fmt = (x: any, digits = 2) => (Number.isFinite(x) ? x.toFixed(digits) : '—')
async function revealDetails() {
  await nextTick()
  if (!point.value && choices.value.length) id.value = choices.value[0].id
  await nextTick()
  document.getElementById('close-check')?.focus()
}
async function closeDetails() {
  id.value = ''
  await nextTick()
  document.getElementById('open-check')?.focus()
}
watch(point, (p) => {
  if (!p) id.value = ''
})
</script>
<template>
  <section id="qualification">
    <div class="gate-bar sheet">
      <div class="gate-heading">
        <strong><ClipboardCheck :size="17" /> {{ t('正式资格检查') }}</strong>
        <small
          :aria-label="
            t(page ? '全球模型' : 'GPT 系列') +
            ' · ' +
            t('正式') +
            ' ' +
            v.points.filter((p: any) => p.formal).length +
            ' / ' +
            v.points.length
          "
        >
          <span>{{ t(page ? '全球模型' : 'GPT 系列') }} · </span>{{ t('正式') }}
          {{ v.points.filter((p: any) => p.formal).length }} / {{ v.points.length }}
        </small>
      </div>
      <ElSelect
        v-model="id"
        filterable
        clearable
        :placeholder="t('查看配置')"
        :aria-label="t('查看配置')"
        class="gate-config"
        @change="($event) => $event && revealDetails()"
      >
        <ElOption v-for="p in choices" :key="p.id" :label="p.id" :value="p.id"
          >{{ p.id }} · {{ p.grade }}</ElOption
        >
      </ElSelect>
      <ElButton
        id="open-check"
        :disabled="!point && !choices.length"
        :aria-label="t('详情')"
        :aria-expanded="!!point"
        :aria-controls="point ? 'gate-details' : undefined"
        @click="revealDetails"
        >{{ t('详情') }}</ElButton
      >
      <ElCheckbox v-model="c.missingOnly" id="missing-switch"
        >{{ t('仅缺测') }} · {{ partial }}</ElCheckbox
      >
    </div>
    <slot />
    <div v-if="report && point" id="gate-details" class="gate-result sheet" :data-id="id">
      <div class="gate-detail-heading">
        <strong><ClipboardCheck :size="17" /> {{ t('正式资格检查') }}</strong>
        <ElButton id="close-check" :aria-label="t('关闭')" :title="t('关闭')" @click="closeDetails"
          ><X :size="16"
        /></ElButton>
      </div>
      <div class="gate-line" aria-live="polite">
        <strong>{{ point.id }}</strong>
        <b :class="{ met: point.formal }"
          >{{ point.grade }} ·
          {{
            zh
              ? point.formal
                ? '正式合格'
                : '未达正式标准'
              : point.formal
                ? 'Eligible'
                : 'Not eligible'
          }}</b
        >
        <span
          >{{ t('得分') }} {{ fmt(point.score) }} · {{ t('成本') }} {{ v.usd ? '$' : ''
          }}{{ fmt(point.cost, 4) }}{{ !v.usd && point.cost != null ? '×' : '' }}</span
        >
        <span
          >{{ t('预算') }} {{ v.usd ? '$' : '' }}{{ c.budget }}{{ v.usd ? '' : '×' }} ·
          {{
            point.cost == null
              ? t('未知')
              : point.cost <= c.budget
                ? zh
                  ? '预算内'
                  : 'Within budget'
                : zh
                  ? '超预算'
                  : 'Over budget'
          }}</span
        >
      </div>
      <div class="gate-list">
        <div v-for="x in report.checks" :key="x.key" :data-gate="x.key" :data-pass="String(x.pass)">
          <strong
            ><b :class="{ met: x.pass }">{{ x.pass ? '✓' : x.pass === false ? '×' : '—' }}</b>
            {{ zh ? x.label : gateLabel(x.key) }}</strong
          >
          <span>{{ zh ? x.value : t(x.value) }}</span>
          <small v-if="!x.pass">{{ zh ? x.need : gateNeed(x.key) }}</small>
        </div>
      </div>
      <p>
        {{
          zh
            ? '✓ 已满足 · × 未满足 · — 证据不足。勾选「仅缺测」可查看缺少坐标或领域证据的配置。「仅预算内」会排除费用未知项。'
            : '✓ Met · × Failed · — Unknown. Missing includes partial domains. Budget filtering excludes unknown costs.'
        }}
      </p>
      <Disclosure :key="id" id="gate-runs">
        <template #summary
          >{{ t('原始统计与来源') }} · {{ rows.length }} / {{ zh ? '分项及分轮' : 'Breakdown' }}
          {{ tasks.length }}</template
        >
        <p v-if="zh">
          首表列出当前任务的原始记录，费用为每题美元。下表列出同一配置的补充明细。Radar 记录墙钟秒数，VB
          记录运行秒数，Bug Hunt 记录两仓库合计分钟，AI BENCHY
          记录分类总响应毫秒和十分制分类分。未披露分项费用时留空，分项不重复计权。
        </p>
        <div class="gate-scroll" tabindex="0">
          <table>
            <thead>
              <tr>
                <th>{{ t('来源') }}</th>
                <th>{{ t('原分 / 满分') }}</th>
                <th>USD / {{ t('题') }}</th>
                <th>{{ t('分钟/题') }}</th>
                <th>{{ t('工具') }} · {{ t('版本') }}</th>
                <th>{{ t('日期') }}</th>
                <th>{{ t('口径') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in rows" :key="r.org + r.bench">
                <td>
                  <a :href="r.url" target="_blank" rel="noopener noreferrer">{{ r.bench }} ↗</a>
                </td>
                <td>{{ r.raw ?? r.score ?? '—' }} / {{ r.max ?? '—' }}</td>
                <td>{{ r.usd ?? '—' }} {{ r.estimated ? t('折算') : '' }}</td>
                <td>{{ r.minutes ?? '—' }}</td>
                <td>{{ [r.modelId, r.tool, r.version].filter(Boolean).join(' · ') || '—' }}</td>
                <td>{{ r.date }}</td>
                <td>{{ r.notes ? t(r.notes) : '—' }}</td>
              </tr>
            </tbody>
          </table>
          <table v-if="tasks.length" class="task-table">
            <thead>
              <tr>
                <th>{{ t('来源') }}</th>
                <th>{{ zh ? '任务或轮次' : 'Task / run' }}</th>
                <th>{{ t('原分 / 满分') }}</th>
                <th>USD</th>
                <th>{{ zh ? '原始耗时' : 'Time' }}</th>
                <th>{{ t('日期') }}</th>
                <th>{{ t('配置') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in tasks" :key="i">
                <td>
                  <a :href="r.url" target="_blank" rel="noopener noreferrer">{{ r.source }} ↗</a>
                </td>
                <td>{{ r.name }}</td>
                <td>{{ r.value }}</td>
                <td>{{ r.usd ?? '—' }}</td>
                <td>{{ r.duration }}</td>
                <td>{{ r.date }}</td>
                <td>{{ r.context }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Disclosure>
      <Disclosure v-if="evidence.length" :key="'related' + id" id="gate-related">
        <template #summary
          >{{
            zh ? '同档其他版本与工具链 · 仅供核对' : 'Other releases and harnesses · reference only'
          }}
          · {{ evidence.length }}</template
        >
        <p v-if="zh">
          下列记录按原榜版本和工具链分开列示。费用与耗时沿用原始单位。未披露覆盖数时显示
          —，延迟与推理时间均不能当作墙钟时间。分项不补入综合成绩，也不借用其他任务的参照费用。
        </p>
        <div class="gate-scroll" tabindex="0">
          <table class="related-table">
            <thead>
              <tr>
                <th>{{ t('来源') }}</th>
                <th>{{ t('配置') }}</th>
                <th>{{ t('原分 / 满分') }}</th>
                <th>{{ t('费用') }}</th>
                <th>{{ zh ? '原始耗时' : 'Time' }}</th>
                <th>{{ t('口径') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in evidence" :key="r.id + r.bench">
                <td>
                  <a :href="r.url" target="_blank" rel="noopener noreferrer">{{ r.bench }} ↗</a><br />{{
                    r.version
                  }}
                  · {{ r.date }}
                </td>
                <td>{{ r.modelId }} · {{ r.effort }}<br />{{ r.tool }}</td>
                <td>
                  {{ r.raw ?? '—' }}{{ r.scoreUnit }} · n={{ r.n ?? '—' }}
                  <div v-for="part in r.parts" :key="part.name">
                    {{ part.name }} · {{ part.raw ?? '—' }}% · n={{ part.n ?? '—' }}
                  </div>
                </td>
                <td>
                  {{ r.rawCost ?? '—' }} {{ r.costUnit }}<br />n={{ r.costCount ?? '—' }} /
                  {{ r.expected ?? '—' }}
                </td>
                <td>
                  {{ r.rawTime ?? '—' }} {{ r.timeUnit }}<br />n={{ r.timeCount ?? '—' }} /
                  {{ r.timeExpected ?? '—' }}
                </td>
                <td>
                  {{ zh ? r.notes : 'Separate release / harness. Partial measurements excluded.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Disclosure>
    </div>
  </section>
</template>
<style scoped>
.gate-bar,
.gate-result {
  padding: 8px 14px;
  min-width: 0;
  font-size: 13px;
  scroll-margin-top: 8px;
}
.gate-bar {
  margin-bottom: var(--gap);
}
.gate-result {
  margin-top: var(--gap);
  padding: 14px 18px;
}
.gate-bar,
.gate-heading,
.gate-detail-heading,
.gate-heading strong,
.gate-detail-heading strong,
.gate-line {
  display: flex;
  align-items: center;
  gap: 8px 14px;
  flex-wrap: wrap;
}
.gate-heading strong,
.gate-detail-heading strong {
  gap: 7px;
  flex-wrap: nowrap;
}
.gate-heading svg,
.gate-detail-heading svg,
.gate-line strong {
  color: var(--accent);
}
.gate-heading,
.gate-detail-heading {
  justify-content: space-between;
}
.gate-heading small {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.gate-config {
  flex: 1;
  min-width: min(220px, 100%);
  max-width: 470px;
}
.gate-bar .el-checkbox {
  margin: 0;
  min-width: 0;
  height: auto;
  min-height: 32px;
  white-space: normal;
}
.gate-bar .el-checkbox :deep(.el-checkbox__label) {
  min-width: 0;
  overflow-wrap: anywhere;
}
.gate-bar .el-checkbox :deep(.el-checkbox__input) {
  flex: none;
}
.gate-line {
  padding: 12px 0;
  border-top: 1px solid var(--line);
  margin-top: 8px;
}
.gate-result b {
  color: light-dark(#995000, #ffc568);
}
.gate-result b.met {
  color: light-dark(#00654e, #6deac6);
}
@media (prefers-reduced-motion: no-preference) {
  .gate-result {
    animation: reveal-result 180ms ease-out;
  }
}
.gate-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr));
  gap: 6px;
}
.gate-list > div {
  display: grid;
  gap: 3px;
  align-content: start;
  background: var(--control-fill);
  padding: 9px 12px;
  border-radius: 9px;
  overflow-wrap: anywhere;
  border-inline-start: 2px solid var(--control-edge);
}
.gate-list > [data-pass='true'] {
  border-inline-start-color: var(--accent);
}
.gate-list > [data-pass='false'] {
  border-inline-start-color: light-dark(#995000, #ffc568);
}
.gate-list > [data-pass='null'] strong b {
  color: var(--muted);
}
.gate-list span {
  font-variant-numeric: tabular-nums;
}
.gate-scroll {
  overflow: auto;
  max-height: 48vh;
  scrollbar-width: thin;
}
.gate-scroll table {
  min-width: 920px;
  width: 100%;
  font-size: 12px;
}
.gate-scroll td,
.gate-scroll th {
  text-align: left;
  padding: 7px 10px;
  overflow-wrap: anywhere;
  white-space: normal;
}
.gate-scroll th {
  position: sticky;
  top: 0;
  background: var(--panel);
  z-index: 1;
}
.related-table td:nth-child(3) {
  min-width: 210px;
}
.gate-scroll td {
  border-bottom: 1px solid var(--line);
}
@media (max-width: 760px) {
  .gate-bar {
    padding: 6px 10px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: 4px 9px;
  }
  .gate-heading {
    grid-column: 1 / -1;
    gap: 3px 8px;
  }
  .gate-heading small span {
    display: none;
  }
  .gate-config {
    grid-row: 2;
    min-width: 0;
    max-width: none;
  }
  .gate-bar > .el-button {
    grid-row: 2;
    grid-column: 2;
  }
  .gate-bar > .el-checkbox {
    grid-row: 3;
    grid-column: 1 / -1;
  }
  .gate-result {
    padding: 10px;
  }
  .gate-line {
    gap: 5px 12px;
  }
}
</style>
