import { init, use, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { ScatterChart, LineChart } from 'echarts/charts'
import {
  BrushComponent,
  DataZoomInsideComponent,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  ToolboxComponent,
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
  ToolboxComponent,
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
      transitionDuration: 0,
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
  let frame: number | undefined
  let surface = ''
  let pixelRatio = 0
  const rev = ref(0)
  const media =
    typeof window === 'undefined'
      ? []
      : [
          matchMedia('(pointer: coarse)'),
          matchMedia('(prefers-color-scheme: dark)'),
          matchMedia('(forced-colors: active)'),
        ]
  onMounted(() => {
    const el = plot.value!
    const signature = (colors: Theme) =>
      JSON.stringify([
        el.clientWidth,
        el.clientHeight,
        colors,
        document.documentElement.lang,
        media.map((query) => query.matches),
        renderer === 'canvas' ? window.devicePixelRatio : 1,
      ])
    // Ancestors can change classes or styles without changing the actual plot surface.
    const refresh = () => {
      if (frame !== undefined) return
      frame = requestAnimationFrame(() => {
        frame = undefined
        if (signature(theme(el)) !== surface) rev.value++
      })
    }
    observer = new ResizeObserver(refresh)
    observer.observe(el)
    window.addEventListener('resize', refresh)
    for (const query of media) query.addEventListener('change', refresh)
    mutations = new MutationObserver(refresh)
    for (let parent: HTMLElement | null = el.parentElement; parent; parent = parent.parentElement) {
      mutations.observe(parent, {
        attributes: true,
        attributeFilter: ['class', 'style', 'lang', 'data-theme', 'data-mode', 'data-darkreader-scheme'],
      })
    }
    stop = watchEffect(
      () => {
        void rev.value
        const colors = theme(el)
        surface = signature(colors)
        if (!el.clientWidth || !el.clientHeight) return
        if (renderer === 'canvas' && instance && pixelRatio !== window.devicePixelRatio) {
          instance.dispose()
          instance = undefined
        }
        if (!instance) {
          pixelRatio = window.devicePixelRatio
          instance = init(el, undefined, { renderer, useDirtyRect: false })
          setup?.(instance)
        } else if (instance.getWidth() !== el.clientWidth || instance.getHeight() !== el.clientHeight) {
          instance.resize()
        }
        instance.setOption(option(colors, el.clientWidth, instance), {
          notMerge: true,
          silent: true,
        })
        after?.(instance)
      },
      { flush: 'post' },
    )
    onBeforeUnmount(() => {
      window.removeEventListener('resize', refresh)
      for (const query of media) query.removeEventListener('change', refresh)
    })
  })
  onBeforeUnmount(() => {
    if (frame !== undefined) cancelAnimationFrame(frame)
    stop?.()
    mutations?.disconnect()
    observer?.disconnect()
    instance?.dispose()
    instance = undefined
  })
  return { plot, chart: () => instance }
}
