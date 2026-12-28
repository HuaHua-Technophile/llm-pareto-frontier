<script setup lang="ts">
import { reactive } from 'vue'
import { ChevronRight } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { ElButton, ElCheckbox, ElSlider, ElInputNumber, ElMessage } from 'element-plus'
import { initial, toggle, fields } from '../state.js'
import { aaTitle } from '../aa.js'
import { save } from './io.js'
import { useSession, pinia, publicState } from './session'
import { translate as t } from './language'
const store = useSession(pinia)
const { state, rows } = storeToRefs(store)
const groups = {
  ability: '能力领域',
  cost: '成本任务组合',
  ao: '能力 · 机构',
  co: '成本 · 机构',
  ab: '能力 · Benchmark',
  cb: '成本 · Benchmark',
}
const expanded = reactive<Record<string, boolean>>({ ability: true, cost: true })
const name = (key: string) => (fields as Record<string, string>)[key] || key
function edited(g: string) {
  const s = state.value
  if (s.linked && g === 'ability') s.w.cost = { ...s.w.ability }
  if (g === 'cost') s.linked = false
  s.preset = '自定义'
}
function edit(g: string, k: string, v: number | boolean | undefined | null) {
  if (typeof v === 'boolean' || !v) toggle(state.value, g, k, !!v)
  else state.value.w[g][k] = Math.min(1e9, Math.max(0, v))
  edited(g)
}
function bulk(g: string, type: number) {
  if (type === 2) state.value.w[g] = (initial(rows.value).w as any)[g]
  else for (const k in state.value.w[g]) toggle(state.value, g, k, type === 1)
  edited(g)
}
function orgs(type: number, only?: string) {
  const s = state.value
  for (const g of ['ao', 'co'])
    for (const k in s.w[g])
      if (!only || only === k) toggle(s, g, k, !only && (type === 2 || (k === 'AA') === !!type))
  if (type === 1) {
    for (const c of s.cards) Object.assign(c, { bench: aaTitle, usd: true })
    store.clear()
  }
  if (type === 0)
    s.cards.forEach((c: any, i: number) => {
      if (c.bench === aaTitle) Object.assign(c, initial(rows.value).cards[i])
    })
  edited('ao')
}
const sum = (g: string) => (Object.values(state.value.w[g]) as number[]).reduce((x, y) => x + y, 0)
function upload() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async () => {
    try {
      const file = input.files?.[0]
      if (!file) return
      if (file.size > 16 * 1024 * 1024) throw Error('16 MiB')
      store.load(await file.text())
    } catch (e) {
      ElMessage.error(
        t('导入失败') + ' · ' + t(e instanceof SyntaxError ? 'JSON' : String((e as Error).message)),
      )
    }
  }
  input.click()
}
</script>
<template>
  <div id="panel">
    <div class="row">
      <ElButton v-for="(text, i) in ['排除 AA', '仅 AA', '全机构']" :key="text" @click="orgs(i)">
        {{ t(text) }}
      </ElButton>
      <ElButton
        @click="save('weights.json', JSON.stringify(publicState(state, store.selected), null, 2))"
      >
        {{ t('导出设置') }}
      </ElButton>
      <ElButton @click="upload()">{{ t('导入设置') }}</ElButton><ElButton @click="store.reset">{{
        t('全部重置')
      }}</ElButton>
    </div>
    <p>{{ t('同时关闭两个轴的机构记录') }}</p>
    <div class="row">
      <ElButton v-for="k in Object.keys(state.w.ao)" :key="k" @click="orgs(-1, k)">− {{ k }}</ElButton>
    </div>
    <p>
      {{
        t('只采纳独立第三方实测或公开投票。排除厂商自报和执行方不明的数据。切到综合排名可调整各项权重。')
      }}
    </p>
    <ElCheckbox v-model="state.linked" @change="edited('ability')">{{ t('成本随能力联动') }}</ElCheckbox>
    <ElCheckbox v-model="state.w.strict">{{ t('仅高可信实测') }}</ElCheckbox>
    <p>
      {{
        t(
          '输入相对百分比，右列按所在面板归一。实际计算在每个可用领域、机构内重新分配，详见有效权重。单独修改成本会解除联动。',
        )
      }}
    </p>
    <section v-for="(label, g) in groups" :key="g" class="weight-group">
      <button
        type="button"
        class="weight-toggle"
        :aria-expanded="!!expanded[g]"
        :aria-controls="'weight-group-' + g"
        @click="expanded[g] = !expanded[g]"
      >
        <ChevronRight :size="16" aria-hidden="true" />
        {{ t(label) }}
        <small
          >{{ Object.values(state.w[g]).filter(Boolean).length }} /
          {{ Object.keys(state.w[g]).length }}</small
        >
      </button>
      <div :id="'weight-group-' + g" class="weight-content" :inert="!expanded[g]">
        <div>
          <div class="row">
            <ElButton v-for="(text, i) in ['清空', '全选', '恢复默认']" :key="i" @click="bulk(g, i)">
              {{ t(text) }}
            </ElButton>
          </div>
          <div v-for="(k, i) in Object.keys(state.w[g])" :id="'w' + g + i" :key="k" class="weight">
            <ElCheckbox :model-value="state.w[g][k] > 0" @change="(v) => edit(g, k, !!v)">{{
              t(name(k))
            }}</ElCheckbox>
            <ElSlider
              :model-value="Math.min(100, state.w[g][k])"
              :aria-label="t(name(k))"
              @update:model-value="(v) => edit(g, k, Number(v))"
            />
            <ElInputNumber
              :model-value="state.w[g][k]"
              :aria-label="t(name(k))"
              :min="0"
              :max="1e9"
              :controls="false"
              @input="(v) => edit(g, k, v)"
            />
            <span class="weight-share">{{
              sum(g) ? ((100 * state.w[g][k]) / sum(g)).toFixed(1) + '%' : t('暂停')
            }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
