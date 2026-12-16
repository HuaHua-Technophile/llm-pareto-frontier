// The tool and static reference pages share the same decorative layer.
// @ts-expect-error liquid-gl 3.0.0 ships a browser ES module without declarations.
import liquidGL from 'liquid-gl'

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

function paint() {
  const ctx = sky.getContext('2d')
  if (!ctx) return
  const ratio = Math.min(1.4, devicePixelRatio, 2100 / Math.max(innerWidth, innerHeight))
  const w = (sky.width = Math.max(1, Math.round(innerWidth * ratio)))
  const h = (sky.height = Math.max(1, Math.round(innerHeight * ratio)))
  const dim = night()
  const bg = getComputedStyle(document.body).getPropertyValue('--custom').trim()
  if (bg || root.dataset.mode === 'oled' || root.dataset.theme === 'oled') {
    ctx.fillStyle = bg || '#000'
    ctx.fillRect(0, 0, w, h)
    return
  }
  const palette = dim
    ? ['#101931', '#30405a', '#192d44', '#548999', '#9684a3', '#829eb9', '#365693']
    : ['#e9f2fc', '#bfd9f0', '#f7ece2', '#69b7c0', '#f4a589', '#fffef6', '#789ddd']
  const base = ctx.createLinearGradient(0, 0, w, h)
  base.addColorStop(0, palette[0])
  base.addColorStop(0.48, palette[1])
  base.addColorStop(1, palette[2])
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  // Translucent bands share a contour. The lens refracts its fine light edges.
  for (let i = 0; i < 5; i++) {
    const y = [0.3, 0.16, 0.56, 0.67, 0.84][i]
    const g = ctx.createLinearGradient(0, h * y, w, 0)
    g.addColorStop(0, palette[[3, 5, 6, 5, 3][i]])
    g.addColorStop(0.6, palette[5])
    g.addColorStop(1, palette[[4, 5, 4, 6, 5][i]])
    ctx.globalAlpha = [0.35, 0.32, 0.3, 0.24, 0.4][i] * (dim ? 0.42 : 1)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-w * 0.1, h * (y + 0.25))
    ctx.bezierCurveTo(w * 0.27, h * (y - 0.36), w * 0.64, h * (y + 0.26), w * 1.1, h * (y - 0.35))
    ctx.bezierCurveTo(w * 0.88, h * (y + 0.22), w * 0.48, h * (y - 0.11), -w * 0.1, h * (y + 0.65))
    ctx.closePath()
    ctx.fill()
    ctx.lineWidth = Math.max(1, ratio)
    ctx.strokeStyle = palette[5]
    ctx.stroke()
  }
  ctx.globalAlpha = 1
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
  frost,
  stationary: { ...frost, tilt: false },
  // A tall table can exceed the snapshot by many viewports. Keep its centre
  // at 1:1 scale and constrain the bevel to avoid clamped edge samples.
  long: { ...frost, tilt: false, magnify: 1, bevelWidth: 0.012, bevelDepth: 0.008, refraction: 0.002 },
  multiple: {
    refraction: 0.007,
    bevelDepth: 0.084,
    bevelWidth: 0.108,
    frost: 4.2,
    shadow: false,
    tilt: true,
    tiltFactor: 5,
    tiltEase: 1000,
    magnify: 1.3,
    interaction: 'fluid',
    interactionStrength: 0.5,
    interactionRadius: 0.64,
    interactionViscosity: 0.5,
  },
}
const mobile = matchMedia('(max-width: 760px)')
function profile(panel: HTMLElement, bounds: DOMRect): keyof typeof presets {
  // Keep chart hit testing, fixed mobile controls and long documents stable.
  if (bounds.height > innerHeight) return 'long'
  if (panel.matches('.graph, .scroll') || (mobile.matches && panel.id === 'toolbar')) return 'stationary'
  if (panel.matches('header,#toolbar')) return 'bar'
  return bounds.width <= 560 && bounds.height <= 360 ? 'multiple' : 'frost'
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
    const preset = profile(panel, rect)
    if (!lenses.size) proxy.dataset.preset = preset
    else if (proxy.dataset.preset !== preset) renew()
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
        resolution: 2,
        aberration: 0,
        specular: true,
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

// Vue adds and removes sections when switching tasks. Avoid rebuilding
// the renderer on chart animations, list updates, and inline SVG changes.
function containsLens(node: Node) {
  return node instanceof HTMLElement && (node.matches('.lens') || node.querySelector('.lens'))
}
const desk = document.querySelector('.desk')
if (desk)
  new MutationObserver((records) => {
    for (const record of records) {
      if (
        Array.from(record.addedNodes).some(containsLens) ||
        Array.from(record.removedNodes).some(containsLens)
      ) {
        renew()
        return
      }
    }
  }).observe(desk, { childList: true, subtree: true })
// Window scrolling is already coalesced by the browser. Update proxies
// before liquidGL's next render instead of waiting for an additional frame.
document.addEventListener(
  'scroll',
  () => {
    if (frame) cancelAnimationFrame(frame)
    align()
  },
  { passive: true },
)
document.addEventListener('scrollend', schedule, { passive: true, capture: true })
window.addEventListener('pageshow', schedule)
document.fonts.ready.then(schedule)
document.addEventListener('animationend', schedule)
window.addEventListener('resize', renew)
document.addEventListener('visibilitychange', () => (document.hidden ? clear() : renew()))
new MutationObserver(renew).observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'data-background'],
})
for (const media of [dark, reduce, opaque, contrast]) media.addEventListener('change', renew)
refresh()
