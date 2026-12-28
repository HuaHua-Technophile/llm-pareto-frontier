<script setup lang="ts">
import { computed } from 'vue'
import Disclosure from '../ui/Disclosure.vue'
import MatrixPlot from './MatrixPlot.vue'
import { display, type RecordRow, type Translate } from './model'
const props = defineProps<{ rows: RecordRow[]; t: Translate }>()
const emit = defineEmits<{ pick: [id: string] }>()
const names = computed(() => [...new Set(props.rows.map((r) => r.id))])
const columns = computed(() => [...new Set(props.rows.map((r) => r.bench))])
const cells = computed(() => {
  const seen = new Set<string>()
  return props.rows.flatMap((r) => {
    const x = columns.value.indexOf(r.bench),
      y = names.value.indexOf(r.id)
    const key = x + ':' + y
    if (seen.has(key) || r.score == null) return []
    seen.add(key)
    return [
      {
        x,
        y,
        value: r.score,
        label: display(r.score, 1) + ' / ' + (r.usd == null ? '—' : '$' + display(r.usd, 3)),
      },
    ]
  })
})
</script>
<template>
  <MatrixPlot
    class="heatmap"
    interactive
    :names="names"
    :columns="columns.map((c) => t(c))"
    :cells="cells"
    :min="0"
    :max="100"
    :t="t"
    @pick="(i) => emit('pick', names[i])"
  />
  <Disclosure id="heat-sources">
    <template #summary>{{ t('原始统计与来源') }}</template>
    <div class="scroll" tabindex="0">
      <table>
        <thead>
          <tr>
            <th>{{ t('配置') }}</th>
            <th>{{ t('任务基准') }}</th>
            <th>{{ t('分数') }}</th>
            <th>{{ t('$/题') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in rows" :key="i">
            <td>
              <button @click="emit('pick', row.id)">{{ row.id }}</button>
            </td>
            <td>{{ t(row.bench) }}</td>
            <td>{{ display(row.score, 1) }}</td>
            <td>{{ display(row.usd, 3) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </Disclosure>
</template>
<style scoped>
.scroll {
  max-height: 45vh;
  overflow: auto;
}
@media (prefers-reduced-motion: no-preference) {
  .scroll button {
    transition:
      background-color 140ms ease,
      color 140ms ease;
  }
}
</style>
