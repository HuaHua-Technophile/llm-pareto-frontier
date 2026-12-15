import jetbrainsLicense from '../fonts/jb-LICENSE.txt?raw'
import fontLicense from '../fonts/font-LICENSE.txt?raw'
import { init, use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { font, type Theme } from './core'
import type { ChartProps } from './model'
import { options } from './options'

use([CanvasRenderer])
function usesGlyph(range: string, chars: number[]) {
  if (!range) return true
  return range.split(',').some((chunk) => {
    const [a, b] = chunk.trim().slice(2).split('-')
    const min = parseInt(a.replaceAll('?', '0'), 16),
      max = parseInt(b ?? a.replaceAll('?', 'f'), 16)
    return chars.some((cp) => cp >= min && cp <= max)
  })
}
async function dataUrl(src: string, base: string) {
  if (src.startsWith('data:')) return src
  const url = new URL(src, base)
  if (location.protocol === 'file:' || url.origin !== location.origin) throw new Error('Font origin')
  const res = await fetch(url)
  if (!res.ok) throw new Error('Font ' + res.status)
  const blob = await res.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
async function embedFonts(svg: string) {
  // A compact file must never read local font binaries or fetch them for export.
  if (import.meta.env.VITE_COMPACT_FILE) return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const xml = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = xml.documentElement
  if (root.localName !== 'svg') throw new Error('SVG')
  const chars = Array.from(new Set(Array.from(root.textContent ?? '', (ch) => ch.codePointAt(0)!)))
  const sources = new Map<string, Promise<string>>()
  for (const sheet of document.styleSheets) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue
    for (const rule of sheet.cssRules) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const family = rule.style.fontFamily.replace(/['"]/g, '')
      if (
        !['JetBrains Mono', 'MiSans'].includes(family) ||
        !usesGlyph(rule.style.getPropertyValue('unicode-range'), chars)
      )
        continue
      const url = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/)?.[1]
      if (!url) continue
      const base = sheet.href || document.baseURI
      const key = new URL(url, base).href
      if (!sources.has(key)) {
        sources.set(
          key,
          dataUrl(url, base).then((inline) => rule.cssText.replace(url, inline)),
        )
      }
    }
  }
  const css = await Promise.all(sources.values())
  if (!css.length) throw new Error('Font styles')
  const style = xml.createElementNS(root.namespaceURI, 'style')
  style.textContent = css.join('\n')
  const credit = xml.createElementNS(root.namespaceURI, 'metadata')
  credit.textContent = [
    'JetBrains Mono',
    jetbrainsLicense,
    'MiSans · Xiaomi · https://hyperos.mi.com/font/download',
    fontLicense,
  ].join('\n')
  root.prepend(credit, style)
  return new Blob([new XMLSerializer().serializeToString(xml)], {
    type: 'image/svg+xml;charset=utf-8',
  })
}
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
    if (!import.meta.env.VITE_COMPACT_FILE)
      await document.fonts.load(
        '12px ' + font,
        JSON.stringify([props.view.eligible.map((p) => p.id), opt.title, opt.xAxis]),
      )
    chart.setOption(opt)
    const file =
      format === 'svg'
        ? await embedFonts(chart.renderToSVGString())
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
