// The tool and static reference pages share the same decorative layer.
// @ts-expect-error liquid-gl 3.0.0 ships a browser ES module without declarations.
import liquidGL from 'liquid-gl'
import { artCount, drawArtwork } from './artwork'
import { createApp } from 'vue'
import ArtMenu from './ArtMenu.vue'

// Only a decorative bitmap and empty, inert geometry are sent to the renderer.
type Lens = {
  el: HTMLElement
  renderer?: { _backendReady?: Promise<boolean> }
  destroy(): void
  updateMetrics(): void
}
const dark = matchMedia('(prefers-color-scheme: dark)')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const opaque = matchMedia('(prefers-reduced-transparency: reduce)')
const contrast = matchMedia('(forced-colors: active)')
const root = document.documentElement
const menu = document.getElementById('art-menu')
if (menu) createApp(ArtMenu).mount(menu)
const surface = document.createElement('div')
const sky = document.createElement('canvas')
surface.className = 'hh-sky'
surface.ariaHidden = 'true'
surface.append(sky)
document.body.prepend(surface)

function night() {
  const scheme = getComputedStyle(document.body).colorScheme
  return scheme === 'dark' || (scheme !== 'light' && dark.matches)
}

const reader = document.querySelector<HTMLElement>('main.lens')!
let travel = 0
let resolution = 2
function oled() {
  return root.dataset.mode === 'oled' || root.dataset.theme === 'oled'
}
// Moving the snapshot target moves the texture coordinates used by liquidGL.
// No readback or per-scroll GPU texture upload is required.
function positionArtwork() {
  const range = reader.scrollHeight - reader.clientHeight
  const progress = range > 0 ? Math.min(1, Math.max(0, reader.scrollTop / range)) : 0
  surface.style.top = -progress * travel + 'px'
}
function paint() {
  const bg = oled() ? '#000' : getComputedStyle(document.body).getPropertyValue('--custom').trim()
  const scale = surface.currentCSSZoom || 1
  const width = surface.clientWidth || innerWidth
  const viewport = Math.ceil(innerHeight / scale)
  travel = bg || reduce.matches ? 0 : viewport * 2
  const height = viewport + travel
  surface.style.height = height + 'px'
  resolution = Math.min(2, 7680 / width, 7680 / height, Math.sqrt(6_000_000 / (width * height)))
  sky.width = Math.max(1, Math.round(width * resolution))
  sky.height = Math.max(1, Math.round(height * resolution))
  if (bg) {
    const ctx = sky.getContext('2d')
    if (ctx) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, sky.width, sky.height)
    }
  } else {
    const index = Number(root.dataset.artwork || 0)
    drawArtwork(sky, Number.isInteger(index) && index >= 0 && index < artCount ? index : 0, night())
  }
  positionArtwork()
}

// One renderer and one background texture serve all materials. Never snapshot
// the table, chart, user settings, or the overlay itself.
const stage = document.createElement('div')
stage.className = 'hh-optics'
stage.ariaHidden = 'true'
stage.inert = true
document.body.append(stage)

const frost = {
  refraction: 0.008,
  bevelDepth: 0.08,
  bevelWidth: 0.15,
  frost: 4,
  shadow: true,
  tilt: true,
  tiltFactor: 1,
  tiltEase: 500,
  magnify: 1.15,
  interaction: 'none',
}
const presets = {
  bar: { ...frost, tiltFactor: 0.5 },
  // Keep the chart hit area, keyboard anchors, and mobile dock fixed.
  stationary: { ...frost, tilt: false },
}

const lenses = new Map<HTMLElement, Lens>()
const panels = new Map<HTMLElement, HTMLElement>()
const resize = new ResizeObserver(schedule)
const transforms = new MutationObserver((records) => {
  for (const proxy of new Set(records.map((record) => record.target as HTMLElement))) {
    panels.get(proxy)?.style.setProperty('--lens-transform', proxy.style.transform)
  }
})
let revision = 0
let frame = 0
let settle: ReturnType<typeof setTimeout>
function clear() {
  revision++
  root.dataset.optics = 'frost'
  transforms.disconnect()
  resize.disconnect()
  panels.forEach((panel) => panel.style.removeProperty('--lens-transform'))
  panels.clear()
  lenses.forEach((lens) => lens.destroy())
  lenses.clear()
  stage.replaceChildren()
}

function align() {
  frame = 0
  // Undo the foreground perspective during measurement to avoid feeding a
  // tilted bounding box back into the next frame's untransformed geometry.
  panels.forEach((panel) => panel.style.removeProperty('--lens-transform'))
  const scale = stage.currentCSSZoom || 1
  const geometry = Array.from(panels, ([proxy, panel]) => ({
    panel,
    proxy,
    rect: panel.getBoundingClientRect(),
    radius: getComputedStyle(panel).borderTopLeftRadius,
  }))
  for (const { panel, proxy, rect, radius } of geometry) {
    if (proxy.style.transform) panel.style.setProperty('--lens-transform', proxy.style.transform)
    Object.assign(proxy.style, {
      left: rect.x / scale + 'px',
      top: rect.y / scale + 'px',
      width: rect.width / scale + 'px',
      height: rect.height / scale + 'px',
      borderRadius: radius,
    })
    lenses.get(proxy)?.updateMetrics()
  }
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(align)
}
function renew() {
  clearTimeout(settle)
  settle = setTimeout(refresh, 150)
}
function refresh() {
  clear()
  if (document.hidden) return
  paint()
  if (reduce.matches || opaque.matches || contrast.matches) return
  const ticket = revision
  for (const panel of document.querySelectorAll<HTMLElement>('.lens')) {
    const proxy = document.createElement('span')
    proxy.className = 'hh-lens'
    proxy.dataset.preset = panel === reader ? 'stationary' : 'bar'
    panels.set(proxy, panel)
    resize.observe(panel)
    stage.append(proxy)
  }
  if (!panels.size) return
  try {
    align()
    const dim = night()
    stage.dataset.tone = dim ? 'dark' : 'light'
    const tint = dim ? 'rgba(0, 0, 0, 0.32)' : 'rgba(255, 255, 255, 0.32)'
    for (const [preset, options] of Object.entries(presets)) {
      const target = `.hh-optics > .hh-lens[data-preset="${preset}"]`
      if (!stage.querySelector(target)) continue
      const created = liquidGL({
        target,
        snapshot: '.hh-sky',
        zIndex: 1,
        resolution,
        aberration: 0,
        specular: !oled(),
        reveal: 'none',
        draggable: false,
        helper: false,
        tint,
        ...options,
        on: {
          init() {
            if (ticket === revision) root.dataset.optics = 'liquid'
          },
        },
      })
      for (const lens of Array.isArray(created) ? created : created ? [created] : [])
        lenses.set(lens.el, lens)
    }
    const canvas = stage.querySelector('canvas')
    if (!canvas || lenses.size !== panels.size) {
      clear()
      return
    }
    // liquid-gl 3.0.0 can resolve backend selection after returning the
    // lenses, e.g. when a browser exposes WebGPU but has no usable adapter.
    lenses
      .values()
      .next()
      .value?.renderer?._backendReady?.then((ready) => {
        if (!ready && ticket === revision) clear()
      })
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        if (ticket === revision) clear()
      },
      { once: true },
    )
    panels.forEach((_, proxy) =>
      transforms.observe(proxy, { attributes: true, attributeFilter: ['style'] }),
    )
    schedule()
  } catch {
    clear()
  }
}

// The mobile dock is fixed to the viewport. Reserve its actual height
// even when translated button labels or the selected count wrap.
const dock = reader.querySelector<HTMLElement>('.tool-actions')
if (dock) {
  const sizeDock = () => root.style.setProperty('--dock-height', dock.offsetHeight + 'px')
  new ResizeObserver(sizeDock).observe(dock)
  sizeDock()
}
reader.addEventListener('scroll', positionArtwork, { passive: true })
const extent = new ResizeObserver(positionArtwork)
for (const child of reader.children) extent.observe(child)
new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.removedNodes) if (node instanceof Element) extent.unobserve(node)
    for (const node of record.addedNodes) if (node instanceof Element) extent.observe(node)
  }
  positionArtwork()
}).observe(reader, { childList: true })
document.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey || event.shiftKey || event.defaultPrevented || !(event.target instanceof Element))
      return
    if (!event.target.closest('header.lens') || event.target.closest('select,input,[role=menu]')) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? reader.clientHeight : 1
    reader.scrollTop += event.deltaY * unit
  },
  { passive: true },
)
document.addEventListener('keydown', (event) => {
  if (
    event.target !== document.body ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.defaultPrevented
  )
    return
  const page = reader.clientHeight * 0.9
  const steps: Record<string, number> = {
    PageUp: -page,
    PageDown: page,
    ' ': event.shiftKey ? -page : page,
    Home: -reader.scrollHeight,
    End: reader.scrollHeight,
    ArrowDown: 40,
    ArrowUp: -40,
  }
  if (Object.hasOwn(steps, event.key)) {
    event.preventDefault()
    reader.scrollTop += steps[event.key]
  }
})
window.addEventListener('pageshow', schedule)
document.fonts.ready.then(schedule)
document.addEventListener('animationend', schedule)
window.addEventListener('resize', renew)
document.addEventListener('visibilitychange', () => (document.hidden ? clear() : renew()))
new MutationObserver(renew).observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'data-background', 'data-artwork'],
})
for (const media of [dark, reduce, opaque, contrast]) media.addEventListener('change', renew)
refresh()
