import { init, use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { type Theme } from './core'
import type { ChartProps } from './model'
import { options } from './options'

use([CanvasRenderer])
export async function download(
  format: 'svg' | 'png',
  props: ChartProps,
  theme: Theme,
  zoom: { start: number; end: number }[],
  w: number,
  h: number,
) {
  if (props.view.aa && format !== 'png') return
  const width = Math.max(1100, Math.ceil(w)),
    height = Math.max(620, Math.ceil(h) + 70)
  const opt = options(props, theme, width, zoom, false, true)
  const node = document.createElement('div')
  const chart = init(node, undefined, {
    renderer: format === 'svg' ? 'svg' : 'canvas',
    width,
    height,
    devicePixelRatio: 1,
  })
  try {
    chart.setOption(opt)
    const file =
      format === 'svg'
        ? new Blob([chart.renderToSVGString()], { type: 'image/svg+xml;charset=utf-8' })
        : await new Promise<Blob>((resolve, reject) => {
            chart
              .renderToCanvas({ pixelRatio: Math.min(3, Math.sqrt(32000000 / (width * height))) })
              .toBlob((b) => (b ? resolve(b) : reject(new Error('PNG'))), 'image/png')
          })
    const anchor = document.createElement('a')
    anchor.href = URL.createObjectURL(file)
    anchor.download = 'frontier-' + (props.global ? 'global' : 'gpt') + '.' + format
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
  } finally {
    chart.dispose()
  }
}
