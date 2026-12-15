<script setup lang="ts">
import { computed, ref } from 'vue'
import MatrixPlot from './MatrixPlot.vue'
import { display, type RecordRow, type Translate } from './model'
const props = defineProps<{ rows: RecordRow[]; t: Translate }>()
const emit = defineEmits<{ pick: [id: string] }>()
const details = ref(false)
const names = computed(() => [...new Set(props.rows.map((r) => r.id))])
const columns = computed(() => [...new Set(props.rows.map((r) => r.bench))])
const cells = computed(() => {
  const seen = new Set<string>()
  return props.rows.flatMap((r) => {
    const x = columns.value.indexOf(r.bench),
      y = names.value.indexOf(r.id)
    const key = x + ':' + y
    if (seen.has(key)) return []
    seen.add(key)
    if (r.score == null) return []
    return [{ x, y, value: r.score, label: display(r.score, 1) + ' / $' + display(r.usd, 3) }]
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
    @pick="(i) => emit('pick', names[i])"
  />
  <details @toggle="details = ($event.target as HTMLDetailsElement).open">
    <summary>{{ t('原始统计与来源') }}</summary>
    <div v-if="details" class="scroll" tabindex="0">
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
  </details>
</template>
<style scoped>
.scroll {
  max-height: 45vh;
  overflow: auto;
}
</style>
