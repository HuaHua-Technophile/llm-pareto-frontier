import { init, use, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { ScatterChart, LineChart } from 'echarts/charts'
import {
  BrushComponent,
  DataZoomInsideComponent,
  GridComponent,
  TooltipComponent,
  TitleComponent,
} from 'echarts/components'
import { LabelLayout } from 'echarts/features'
import { SVGRenderer } from 'echarts/renderers'
import { onMounted, onBeforeUnmount, ref, watchEffect } from 'vue'

use([
  SVGRenderer,
  ScatterChart,
  LineChart,
  GridComponent,
  DataZoomInsideComponent,
  BrushComponent,
  TooltipComponent,
  TitleComponent,
  LabelLayout,
])
export const font =
  "'JetBrains Mono', 'Cascadia Mono', Consolas, 'SFMono-Regular', Menlo, Monaco, 'DejaVu Sans Mono', 'Liberation Mono', 'Roboto Mono', 'Droid Sans Mono', 'Courier New', 'MiSans', 'MiSans VF', 'Source Han Sans SC', '思源黑体', 'Noto Sans SC', 'Noto Sans CJK SC', 'Microsoft YaHei', '微软雅黑', system-ui, sans-serif"
function theme(el: HTMLElement) {
  const style = getComputedStyle(el)
  const read = (key: string) => style.getPropertyValue('--' + key).trim()
  return {
    text: read('text') || style.color,
    panel: read('panel') || '#fff',
    muted: read('muted') || '#707981',
    line: read('line') || '#d9dee4',
    accent: read('accent') || '#168570',
  }
}
export type Theme = ReturnType<typeof theme>
export function basic(c: Theme) {
  return {
    animation: false,
    textStyle: { fontFamily: font, color: c.text },
    tooltip: {
      confine: true,
      renderMode: 'richText',
      textStyle: { fontFamily: font, fontSize: 12, color: c.text },
      backgroundColor: c.panel,
      borderColor: c.line,
    },
  }
}
export function usePlot(
  option: (theme: Theme, width: number, chart: ECharts) => EChartsCoreOption,
  setup?: (chart: ECharts) => void,
  after?: (chart: ECharts) => void,
  renderer: 'svg' | 'canvas' = 'canvas',
) {
  const plot = ref<HTMLElement>()
  let instance: ECharts | undefined
  let observer: ResizeObserver
  let mutations: MutationObserver
  let stop: (() => void) | undefined
  const rev = ref(0)
  const refresh = () => rev.value++
  onMounted(() => {
    const el = plot.value!
    observer = new ResizeObserver(refresh)
    observer.observe(el)
    mutations = new MutationObserver(refresh)
    for (let parent: HTMLElement | null = el.parentElement; parent; parent = parent.parentElement) {
      mutations.observe(parent, {
        attributes: true,
        attributeFilter: ['class', 'style', 'lang', 'data-theme'],
      })
    }
    stop = watchEffect(
      () => {
        void rev.value
        if (!el.clientWidth || !el.clientHeight) return
        if (!instance) {
          instance = init(el, undefined, { renderer, useDirtyRect: false })
          setup?.(instance)
        } else if (instance.getWidth() !== el.clientWidth || instance.getHeight() !== el.clientHeight) {
          instance.resize()
        }
        instance.setOption(option(theme(el), el.clientWidth, instance), {
          notMerge: true,
          silent: true,
        })
        after?.(instance)
      },
      { flush: 'post' },
    )
  })
  onBeforeUnmount(() => {
    stop?.()
    mutations?.disconnect()
    observer?.disconnect()
    instance?.dispose()
    instance = undefined
  })
  return { plot, chart: () => instance }
}
