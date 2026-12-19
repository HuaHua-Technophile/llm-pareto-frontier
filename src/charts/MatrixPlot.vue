<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { usePlot, basic, font } from './core'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { HeatmapChart } from 'echarts/charts'
import { VisualMapContinuousComponent } from 'echarts/components'
use([CanvasRenderer, HeatmapChart, VisualMapContinuousComponent])
const props = defineProps<{
  names: string[]
  columns: string[]
  cells: { x: number; y: number; value: number; label: string }[]
  min: number
  max: number
  interactive?: boolean
}>()
const emit = defineEmits<{ pick: [i: number] }>()
const offset = ref(0),
  columnOffset = ref(0),
  capacity = ref(8)
const size = 16
const page = computed(() =>
  Math.min(offset.value, Math.max(0, Math.ceil(props.names.length / size) - 1)),
)
const start = computed(() => page.value * size)
const visible = computed(() => props.names.slice(start.value, start.value + size))
const first = computed(
  () =>
    Math.min(columnOffset.value, Math.max(0, Math.ceil(props.columns.length / capacity.value) - 1)) *
    capacity.value,
)
const shown = computed(() => props.columns.slice(first.value, first.value + capacity.value))
const batch = computed(() =>
  props.cells.filter(
    (c) =>
      c.y >= start.value &&
      c.y < start.value + size &&
      c.x >= first.value &&
      c.x < first.value + capacity.value,
  ),
)
const { plot } = usePlot(
  (c, width) => {
    const narrow = width < 700
    const axis = { type: 'category', axisTick: { show: false }, axisLine: { show: false } }
    const text = {
      color: c.muted,
      fontSize: 11,
      fontFamily: font,
      interval: 0,
      overflow: 'truncate',
    }
    const left = narrow ? 112 : 222
    capacity.value = Math.max(1, Math.floor((width - left - 42) / 75))
    return {
      ...basic(c),
      grid: { left, right: 32, top: 98, bottom: 14, outerBoundsMode: 'none' },
      xAxis: {
        ...axis,
        position: 'top',
        data: shown.value,
        axisLabel: { ...text, rotate: 45, width: 110 },
      },
      yAxis: {
        ...axis,
        inverse: true,
        data: visible.value,
        axisLabel: {
          ...text,
          width: left - 14,
          lineHeight: 13,
          formatter: (value: string) => (narrow ? value.replace(' · ', '\n') : value),
        },
      },
      visualMap: {
        show: false,
        type: 'continuous',
        min: props.min,
        max: props.max,
        dimension: 2,
        inRange: { color: props.min < 0 ? ['#bb5937', c.panel, c.accent] : [c.panel, c.accent] },
      },
      tooltip: {
        ...basic(c).tooltip,
        formatter: ({ dataIndex }: { dataIndex: number }) => {
          const cell = batch.value[dataIndex]
          return [props.names[cell.y], props.columns[cell.x], cell.label].join('\n')
        },
      },
      series: [
        {
          type: 'heatmap',
          cursor: props.interactive ? 'pointer' : 'default',
          itemStyle: { borderColor: c.panel, borderWidth: 2, borderRadius: 4 },
          label: {
            show: true,
            fontFamily: font,
            fontSize: 11,
            formatter: ({ dataIndex }: { dataIndex: number }) =>
              batch.value[dataIndex].label.replace(' / ', '\n'),
          },
          data: batch.value.map((cell) => [cell.x - first.value, cell.y - start.value, cell.value]),
        },
      ],
    }
  },
  (chart) =>
    chart.on('click', (event) => {
      const cell = batch.value[(event as { dataIndex: number }).dataIndex]
      if (cell && props.interactive) emit('pick', cell.y)
    }),
)
</script>
<template>
  <div class="matrix">
    <div v-if="names.length > size" class="pager">
      <button aria-label="←" :disabled="!page" @click="offset = page - 1">
        <ChevronLeft :size="15" />
      </button>
      <span :key="start">↕ {{ start + 1 }}–{{ start + visible.length }} / {{ names.length }}</span>
      <button aria-label="→" :disabled="start + size >= names.length" @click="offset = page + 1">
        <ChevronRight :size="15" />
      </button>
    </div>
    <div v-if="columns.length > capacity" class="pager">
      <button aria-label="←" :disabled="!first" @click="columnOffset = first / capacity - 1">
        <ChevronLeft :size="15" />
      </button>
      <span :key="first">↔ {{ first + 1 }}–{{ first + shown.length }} / {{ columns.length }}</span>
      <button
        aria-label="→"
        :disabled="first + capacity >= columns.length"
        @click="columnOffset = first / capacity + 1"
      >
        <ChevronRight :size="15" />
      </button>
    </div>
    <div class="plot-scroll">
      <div ref="plot" :style="{ height: 112 + visible.length * (interactive ? 40 : 30) + 'px' }" />
    </div>
  </div>
</template>
<style scoped>
.matrix {
  min-width: 0;
}
.pager {
  display: inline-flex;
  margin-right: 10px;
  gap: 4px;
  align-items: center;
  font-size: 12px;
}
.pager button {
  border: 1px solid var(--line);
  background: transparent;
  color: inherit;
  display: flex;
  padding: 6px;
  border-radius: 6px;
  cursor: pointer;
}
.pager button:disabled {
  opacity: 0.4;
}
@media (prefers-reduced-motion: no-preference) {
  .pager button {
    transition:
      background-color 140ms ease,
      color 140ms ease,
      opacity 140ms ease;
  }
  .pager button svg {
    transition: transform 130ms ease;
  }
  .pager button:enabled:active svg {
    transform: scale(0.84);
  }
  .pager span {
    animation: page-in 180ms ease-out;
  }
  @keyframes page-in {
    from {
      color: var(--accent);
      opacity: 0.45;
      transform: translateY(3px);
    }
  }
}
.plot-scroll {
  overflow-x: auto;
}
</style>
