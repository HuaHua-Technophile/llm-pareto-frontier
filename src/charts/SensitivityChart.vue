<script setup lang="ts">
import { computed } from 'vue'
import { display, type Translate } from './model'
import MatrixPlot from './MatrixPlot.vue'
const fields = ['spearman', 'kendall', 'costSpearman', 'costKendall', 'jaccard'] as const
type Entry = { name: string } & Record<(typeof fields)[number], number | null>
const props = defineProps<{ list: Entry[]; t: Translate }>()
const cells = computed(() =>
  props.list.flatMap((entry, y) =>
    fields.flatMap((key, x) => {
      const value = entry[key]
      return value == null ? [] : [{ x, y, value, label: display(value, 3) }]
    }),
  ),
)
</script>
<template>
  <MatrixPlot
    class="sensitivity"
    :names="list.map((row) => t(row.name))"
    :columns="['能力 ρ', '能力 τ', '成本 ρ', '成本 τ', '前沿 J'].map((k) => t(k))"
    :cells="cells"
    :min="-1"
    :max="1"
    :t="t"
  />
</template>
