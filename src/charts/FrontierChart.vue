<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, shallowRef, nextTick } from 'vue'
import { Minus, Plus, Scan, RotateCcw, Maximize, Minimize, Download, X } from '@lucide/vue'
import type { ECharts } from 'echarts/core'
import { usePlot, type Theme } from './core'
import { options, label, xWindow } from './options'
import { groupsFor, hits, coordinate, display, type ChartProps, type Point } from './model'

const props = defineProps<{
  global: boolean
  highlight?: string | string[]
  selected: Set<string>
  view: ChartProps['view']
  state: ChartProps['state']
  t: (key: string) => string
}>()
const emit = defineEmits<{ pick: [id: string]; add: [ids: string[]] }>()
const points = computed(() => (props.state.only ? props.view.front : props.view.eligible))
const groups = computed(() => groupsFor(props))
const estimated = computed(() => points.value.some((p) => p.estimated))
const highlighted = computed(() =>
  points.value.some((p) =>
    Array.isArray(props.highlight) ? props.highlight.includes(p.id) : props.highlight === p.id,
  ),
)
const selectedPoints = computed(() => points.value.some((p) => props.selected.has(p.id)))
const section = ref<HTMLElement>()
const choices = shallowRef<Point[]>([])
const positions = shallowRef<number[][]>([])
const full = ref(false),
  boxing = ref(false),
  busy = ref(false),
  failed = ref(false)
const mobile = () => matchMedia('(pointer:coarse)').matches
let theme: Theme,
  previous = ''
const initial = () => [
  { start: 0, end: 100 },
  { start: 0, end: 100 },
]
let zoom = initial()
const project = (instance: ECharts, p: Point) =>
  instance.convertToPixel({ gridIndex: 0 }, coordinate(p)) as number[]
function gridRect(instance: ECharts) {
  return (
    instance as unknown as {
      getModel: () => {
        getComponent: (name: string) => { coordinateSystem: { getRect: () => DOMRectReadOnly } }
      }
    }
  )
    .getModel()
    .getComponent('grid')
    .coordinateSystem.getRect()
}
function positionsFor(instance: ECharts) {
  if (!points.value.length) return
  const el = instance.getDom()

  // Ask the rendered axis for the grid boundary, also after a zoom.
  el.dataset.gridY = String(gridRect(instance).y)
  positions.value = points.value.map((p) => project(instance, p))
}
function readZoom(instance: ECharts) {
  if (!points.value.length) return
  closeChoices()
  zoom = (instance.getOption().dataZoom as typeof zoom).map(({ start, end }) => ({ start, end }))
  if (props.state.log) {
    const [min, max] = xWindow(points.value, true, zoom[0])
    instance.setOption({ xAxis: [{ min, max }] }, { silent: true })
  }
  positionsFor(instance)
}
function setup(instance: ECharts) {
  const dom = instance.getDom()
  Object.defineProperty(dom, 'getLabels', {
    configurable: true,
    value: () => {
      const names = new Set(points.value.map(label))
      return [...dom.querySelectorAll('svg text')]
        .filter((el) => names.has(el.textContent || ''))
        .map((el) => el.getBoundingClientRect().toJSON())
    },
  })
  instance.on('datazoom', () => readZoom(instance))
  // Replacing the logarithmic viewport resets ECharts' drag state. Retain the
  // initial dataZoom percentages until the mouse is released, so a drag moves
  // exactly as far as the pointer instead of stopping at the first frame.
  const zr = instance.getZr()
  let drag: { x: number; y: number; window: typeof zoom } | undefined
  zr.on('mousedown', (e) => {
    drag = undefined
    if (!props.state.log || mobile() || boxing.value || !points.value.length) return
    if (!instance.containPixel({ gridIndex: 0 }, [e.offsetX, e.offsetY])) return
    drag = { x: e.offsetX, y: e.offsetY, window: zoom }
  })
  zr.on('mouseup', () => {
    drag = undefined
  })
  zr.on('globalout', () => {
    drag = undefined
  })
  zr.on('mousemove', (e) => {
    if (!drag || boxing.value) return
    const bounds = gridRect(instance)
    const delta = [(drag.x - e.offsetX) / bounds.width, (e.offsetY - drag.y) / bounds.height]
    const batch = drag.window.map(({ start, end }, dataZoomIndex) => {
      const shift = Math.min(100 - end, Math.max(-start, delta[dataZoomIndex] * (end - start)))
      return { dataZoomIndex, start: start + shift, end: end + shift }
    })
    if (batch.some((range, i) => Math.abs(zoom[i].start - range.start) > 1e-8)) {
      instance.dispatchAction({ type: 'dataZoom', batch })
    }
  })
  instance.getZr().on('click', (e) => {
    if (boxing.value || !points.value.length) return
    const near = hits(
      points.value,
      (p) => project(instance, p),
      e.offsetX,
      e.offsetY,
      mobile() ? 19 : 11,
    ).filter((p) => instance.containPixel({ gridIndex: 0 }, project(instance, p)))
    if (near.length === 1) emit('pick', near[0].id)
    choices.value = near.length > 1 ? near : []
    if (choices.value.length) instance.dispatchAction({ type: 'hideTip' })
  })
  instance.on('brushEnd', (event) => {
    const area = (event as { areas: { range: number[][] }[] }).areas[0]
    if (!area) return
    const [[left, right], [top, bottom]] = area.range
    const ids = points.value
      .filter((p) => {
        const [x, y] = project(instance, p)
        return x >= left && x <= right && y >= top && y <= bottom
      })
      .map((p) => p.id)
    queueMicrotask(() => {
      brush(false)
      if (ids.length) emit('add', ids)
    })
  })
}
const { plot, chart } = usePlot(
  (style, width) => {
    theme = style
    const signature = JSON.stringify([
      props.view.c.bench,
      props.state.log,
      props.global,
      points.value.map((p) => [p.id, p.cost, p.score]),
    ])
    if (signature !== previous) {
      previous = signature
      zoom = initial()
      closeChoices()
    }
    return options(props, theme, width, zoom, mobile())
  },
  setup,
  (instance) => {
    positionsFor(instance)
    if (boxing.value) activateBrush(true)
  },
  'svg',
)
function scale(factor: number) {
  const batch = zoom.map(({ start, end }, dataZoomIndex) => {
    const half = Math.min(50, Math.max(0.05, ((end - start) * factor) / 2))
    const center = Math.max(half, Math.min(100 - half, (start + end) / 2))
    return { dataZoomIndex, start: center - half, end: center + half }
  })
  chart()?.dispatchAction({ type: 'dataZoom', batch })
}
function activateBrush(active: boolean) {
  chart()?.dispatchAction({
    type: 'takeGlobalCursor',
    key: 'brush',
    brushOption: { brushType: active ? 'rect' : false, brushMode: 'single' },
  })
}
function brush(active: boolean) {
  boxing.value = active
  closeChoices()
  if (!active) chart()?.dispatchAction({ type: 'brush', areas: [] })
  activateBrush(active)
}
function reset() {
  brush(false)
  zoom = initial()
  scale(1)
}
function key(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (choices.value.length) closeChoices()
    else if (boxing.value) brush(false)
    else if (full.value) toggleFull()
  }
}
function closeChoices() {
  if (section.value?.querySelector('.choices')?.contains(document.activeElement))
    plot.value?.focus({ preventScroll: true })
  choices.value = []
}
function syncFullscreen() {
  full.value = document.fullscreenElement === section.value
}
async function toggleFull() {
  if (document.fullscreenElement) await document.exitFullscreen()
  else if (full.value) full.value = false
  else {
    try {
      await section.value!.requestFullscreen()
    } catch {
      full.value = true
    }
  }
}
onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  document.addEventListener('keydown', key)
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  document.removeEventListener('keydown', key)
})
function keyboard(i: number) {
  const instance = chart()
  const point = points.value[i]
  if (!instance || !point) return
  if (!instance.containPixel({ gridIndex: 0 }, project(instance, point))) reset()
  nextTick(() => {
    if (chart() === instance && point === points.value[i])
      instance.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: i })
  })
}
async function save(format: 'png' | 'svg') {
  if (!chart()) return
  failed.value = false
  busy.value = true
  try {
    const { download } = await import('./export')
    if (!chart()) return
    await download(format, props, theme, zoom, chart()!.getWidth(), chart()!.getHeight())
  } catch (error) {
    console.error(error)
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section ref="section" class="frontier-chart" :class="{ full }">
    <div v-if="points.length" class="plot-actions">
      <button data-action="zoom-in" :aria-label="t('放大')" :title="t('放大')" @click="scale(0.72)">
        <Plus />
      </button>
      <button data-action="zoom-out" :aria-label="t('缩小')" :title="t('缩小')" @click="scale(1.4)">
        <Minus />
      </button>
      <button
        data-action="brush"
        :title="t('框选')"
        :aria-label="t('框选')"
        :aria-pressed="boxing"
        @click="brush(!boxing)"
      >
        <Scan />
      </button>
      <button data-action="reset" :aria-label="t('复位')" :title="t('复位')" @click="reset">
        <RotateCcw />
      </button>
      <button data-action="full" :title="t('全屏')" :aria-label="t('全屏')" @click="toggleFull">
        <Minimize v-if="full" /><Maximize v-else />
      </button>
      <span class="spacer" />
      <span class="instructions">{{ t('·\u3000拖动平移，滚轮缩放，点击对比。') }}</span>
      <button data-action="png" :disabled="busy" @click="save('png')"><Download /> PNG</button>
      <button v-if="!view.aa" data-action="svg" :disabled="busy" @click="save('svg')">SVG</button>
      <span v-if="failed" role="alert">⚠</span>
    </div>
    <div v-show="points.length" class="plot-stage">
      <div
        ref="plot"
        :id="global ? 'plot1' : 'plot0'"
        class="plot"
        tabindex="-1"
        :class="{ boxing }"
        @pointerdown.capture="
          (e) => {
            if (e.shiftKey && !boxing) brush(true)
          }
        "
      />
      <button
        v-for="(p, i) of points"
        :key="p.id"
        class="key-point"
        :style="{ left: positions[i]?.[0] + 'px', top: positions[i]?.[1] + 'px' }"
        :data-x="positions[i]?.[0]"
        :data-y="positions[i]?.[1]"
        :data-point="p.id"
        :aria-pressed="selected.has(p.id)"
        :aria-label="
          p.id + ' · ' + display(p.score) + ' · ' + display(p.cost, 3) + (view.usd ? ' USD' : '×')
        "
        @focus="keyboard(i)"
        @blur="chart()?.dispatchAction({ type: 'hideTip' })"
        @click="emit('pick', p.id)"
      />
      <Transition name="point-menu">
        <div v-if="choices.length" class="choices" role="group" :aria-label="t('配置')">
          <button :aria-label="t('关闭')" @click="closeChoices"><X /></button>
          <button
            v-for="p of choices"
            :key="p.id"
            :data-id="p.id"
            :aria-pressed="selected.has(p.id)"
            @click="emit('pick', p.id)"
          >
            {{ selected.has(p.id) ? '✓' : '○' }} {{ p.id }} · {{ display(p.score) }} ·
            {{ display(p.cost, 3) }}{{ view.usd ? ' USD' : '×' }}
          </button>
        </div>
      </Transition>
    </div>
    <div v-if="points.length" class="plot-legend">
      <span class="symbols"><b class="front-symbol">━ ◎</b>{{ t('前沿 / 双圈拐点') }}</span>
      <span v-if="view.c.budget > 0" class="symbols budget-symbol"
        ><b>┆ ○</b>{{ t('虚线预算 / 金圈最优') }}</span
      >
      <span v-if="estimated" class="symbols"><b>◆</b>{{ t('估算费用') }}</span>
      <span v-if="selectedPoints" class="symbols"><b class="selected-symbol">○</b>{{ t('已选') }}</span>
      <span v-if="highlighted" class="symbols"><b>◯</b>{{ t('搜索匹配') }}</span>
      <span v-for="[name, color] in groups" :key="name"
        ><i :style="{ backgroundColor: color }" />{{ name }}</span
      >
    </div>
    <p v-else>
      {{
        t(
          '暂无可比坐标。请检查所选领域和多源限制。综合缺跨机构共同配置时，请切到 VB v4、LiveBench Coding 或 LiveBench Agentic 查看单榜。缺 Sol medium 时可选原榜美元。正式集要求完整覆盖与多源验证。',
        )
      }}
    </p>
  </section>
</template>
<style scoped>
.frontier-chart {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--text);
  container-type: inline-size;
}
.plot-stage {
  position: relative;
  overflow: hidden;
  height: clamp(380px, 54svh, 1050px);
}
.plot {
  width: 100%;
  height: 100%;
  touch-action: pan-y;
}
.plot.boxing {
  touch-action: none;
}
.plot-actions,
.plot-legend {
  display: flex;
  align-items: center;
  gap: 3px;
}
.plot-legend {
  flex-wrap: wrap;
  justify-content: center;
  column-gap: 14px;
  row-gap: 3px;
  font-size: 12px;
  color: var(--muted);
}
.plot-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.symbols b {
  font-size: 14px;
  line-height: 1;
  color: var(--text);
  flex: none;
}
.symbols .front-symbol,
.symbols .selected-symbol {
  color: var(--accent);
}
.budget-symbol b {
  color: light-dark(#996000, #ffca61);
}
.plot-legend i {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}
.frontier-chart button {
  margin: 0;
  min-height: 32px;
  min-width: 32px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: none;
  border-radius: 7px;
  background: transparent;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
}
.frontier-chart button:focus-visible,
button[aria-pressed='true'] {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}
@media (hover: hover) and (pointer: fine) {
  .frontier-chart button:enabled:hover {
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }
}
.frontier-chart svg {
  width: 16px;
  height: 16px;
}
.spacer {
  flex: 1;
}
.instructions {
  display: none;
  color: var(--muted);
  font-size: 11px;
  margin-right: 8px;
}
@media (pointer: fine) {
  @container (min-width: 850px) {
    .instructions {
      display: block;
    }
  }
}
.frontier-chart .key-point {
  position: absolute;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, -50%);
  border-radius: 50%;
}
.key-point:focus-visible {
  opacity: 1;
  outline: 2px solid var(--text);
  outline-offset: -3px;
}
.choices {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  max-height: 60%;
  overflow: auto;
  background: var(--popup-fill);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 5px;
}
.choices button {
  justify-content: flex-start;
  text-align: left;
  color: var(--text);
}
.point-menu-leave-active {
  pointer-events: none;
}
.plot-actions button:disabled {
  opacity: 0.55;
  cursor: progress;
}
@media (prefers-reduced-motion: no-preference) {
  .plot-actions button,
  .choices button {
    transition:
      background-color 140ms ease,
      color 140ms ease,
      opacity 140ms ease;
  }
  .plot-actions button svg {
    transition: transform 130ms ease;
  }
  .plot-actions button:enabled:active svg {
    transform: scale(0.84);
  }
  .point-menu-enter-active,
  .point-menu-leave-active {
    transition:
      opacity 150ms ease,
      transform 150ms ease;
  }
  .point-menu-enter-from,
  .point-menu-leave-to {
    opacity: 0;
    transform: translateY(6px);
  }
  .plot-legend span {
    animation: legend-in 180ms ease-out;
  }
  .plot-legend i {
    transition: background-color 180ms ease;
  }
  @keyframes legend-in {
    from {
      opacity: 0;
      transform: translateY(3px);
    }
  }
}
.full {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: var(--popup-fill);
  padding: 12px;
}
.full::backdrop {
  background: var(--bg);
}
.full .plot-stage {
  flex: 1;
  min-height: 0;
}
.full .plot-legend {
  max-height: 30dvh;
  overflow: auto;
}
@media (max-width: 600px) {
  .plot-stage {
    height: clamp(315px, 45svh, 470px);
  }
  .frontier-chart button {
    padding: 0 5px;
    min-height: 36px;
  }
}
/* An enterable tooltip may otherwise intercept the pointer during a fast pan. */
.plot:active :deep(.frontier-tip) {
  pointer-events: none !important;
  visibility: hidden !important;
}
/* Send both fingers to the same ZRender target even across paths and labels. */
@media (pointer: coarse) {
  .frontier-chart button {
    min-width: 44px;
    min-height: 44px;
  }
  .frontier-chart .plot-actions button {
    min-height: 44px;
  }
  .plot :deep(svg *) {
    pointer-events: none;
  }
}
@container (max-width: 480px) {
  .plot-actions {
    gap: 0;
  }
  .plot-actions .spacer {
    display: none;
  }
  .plot-actions button {
    flex: 1 1 0;
    min-width: 0;
    padding-inline: 2px;
  }
  .plot-actions [data-action='png'] svg {
    display: none;
  }
  .plot-legend {
    justify-content: flex-start;
    column-gap: 10px;
  }
}
</style>
