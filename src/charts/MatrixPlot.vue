<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { usePlot, basic, font } from './core'
import type { Translate } from './model'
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
  t: Translate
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
    Math.min(
      Math.floor(columnOffset.value / capacity.value),
      Math.max(0, Math.ceil(props.columns.length / capacity.value) - 1),
    ) * capacity.value,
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
watch(
  () => props.names.length,
  () => (offset.value = page.value),
)
watch(
  () => props.columns.length,
  () => {
    columnOffset.value = Math.min(columnOffset.value, Math.max(0, props.columns.length - 1))
  },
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
    const left = narrow ? Math.min(112, Math.floor(width * 0.36)) : 222
    const right = 12
    capacity.value = Math.max(1, Math.floor((width - left - right) / 76))
    const columnWidth = Math.max(44, (width - left - right) / Math.max(1, shown.value.length) - 8)
    const cells = batch.value
    const { names, columns } = props
    const coordinates = new Set(cells.map((cell) => `${cell.x - first.value}:${cell.y - start.value}`))
    const missing = visible.value.flatMap((_, y) =>
      shown.value.flatMap((_, x) => (coordinates.has(`${x}:${y}`) ? [] : [[x, y, 0]])),
    )
    return {
      ...basic(c),
      grid: { left, right, top: 62, bottom: 8, outerBoundsMode: 'none' },
      xAxis: {
        ...axis,
        position: 'top',
        data: shown.value,
        axisLabel: { ...text, width: columnWidth, overflow: 'break', lineHeight: 13, margin: 5 },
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
      visualMap: [
        {
          show: false,
          type: 'continuous',
          min: props.min,
          max: props.max,
          dimension: 2,
          seriesIndex: 0,
          inRange: { color: props.min < 0 ? ['#bb5937', c.panel, c.accent] : [c.panel, c.accent] },
        },
        {
          show: false,
          type: 'continuous',
          min: 0,
          max: 1,
          dimension: 2,
          seriesIndex: 1,
          inRange: { color: ['transparent', 'transparent'] },
        },
      ],
      tooltip: {
        ...basic(c).tooltip,
        formatter: ({ dataIndex }: { dataIndex: number }) => {
          const cell = cells[dataIndex]
          return cell ? [names[cell.y], columns[cell.x], cell.label].join('\n') : ''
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
              cells[dataIndex]?.label.replace(' / ', '\n') ?? '',
          },
          data: cells.map((cell) => [cell.x - first.value, cell.y - start.value, cell.value]),
        },
        {
          type: 'heatmap',
          silent: true,
          tooltip: { show: false },
          itemStyle: { color: 'transparent', borderColor: c.line, borderWidth: 1, borderRadius: 3 },
          label: { show: true, formatter: '—', fontFamily: font, fontSize: 11, color: c.muted },
          // Geometry only: missing cells are excluded from the color scale and tooltips.
          data: missing,
        },
      ],
    }
  },
  (chart) =>
    chart.on('click', (event) => {
      const { seriesIndex, dataIndex } = event as { seriesIndex: number; dataIndex: number }
      if (seriesIndex !== 0) return
      const cell = batch.value[dataIndex]
      if (cell && props.interactive) emit('pick', cell.y)
    }),
)
</script>
<template>
  <div class="matrix">
    <div class="matrix-toolbar">
      <div v-if="names.length > size" class="pager" role="group" :aria-label="t('配置')">
        <button aria-label="←" :disabled="!page" @click="offset = page - 1">
          <ChevronLeft :size="15" />
        </button>
        <span :key="start" aria-live="polite"
          >↕ {{ start + 1 }}–{{ start + visible.length }} / {{ names.length }}</span
        >
        <button aria-label="→" :disabled="start + size >= names.length" @click="offset = page + 1">
          <ChevronRight :size="15" />
        </button>
      </div>
      <div v-if="columns.length > capacity" class="pager" role="group" :aria-label="t('显示列')">
        <button aria-label="←" :disabled="!first" @click="columnOffset = first - capacity">
          <ChevronLeft :size="15" />
        </button>
        <span :key="first" aria-live="polite"
          >↔ {{ first + 1 }}–{{ first + shown.length }} / {{ columns.length }}</span
        >
        <button
          aria-label="→"
          :disabled="first + capacity >= columns.length"
          @click="columnOffset = first + capacity"
        >
          <ChevronRight :size="15" />
        </button>
      </div>
      <div class="color-scale" :class="{ diverging: min < 0 }">
        <span>{{ min }}</span><i aria-hidden="true" /><span>{{ max }}</span>
        <span class="missing-label">— {{ t('未知') }}</span>
      </div>
    </div>
    <div class="plot-scroll">
      <div
        ref="plot"
        :style="{ height: 70 + visible.length * (interactive ? 38 : 28) + 'px' }"
        role="img"
        :aria-label="shown.join(' · ')"
      />
    </div>
  </div>
</template>
<style scoped>
.matrix {
  min-width: 0;
}
.matrix-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
}
.pager {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: 12px;
  white-space: nowrap;
}
.color-scale {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-inline-start: auto;
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.color-scale i {
  display: inline-block;
  width: 78px;
  height: 9px;
  border-radius: 4px;
  border: 1px solid var(--line);
  background: linear-gradient(90deg, var(--panel), var(--accent));
}
.missing-label {
  white-space: nowrap;
  margin-inline-start: 4px;
}
.color-scale.diverging i {
  background: linear-gradient(90deg, #bb5937, var(--panel), var(--accent));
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
  cursor: default;
}
.pager button:enabled:focus-visible {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
}
@media (hover: hover) and (pointer: fine) {
  .pager button:enabled:hover {
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    color: var(--accent);
  }
}
@media (pointer: coarse) {
  .pager button {
    min-width: 36px;
    min-height: 44px;
    justify-content: center;
    align-items: center;
  }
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
