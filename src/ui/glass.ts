// Loaded after the chart mounts. Never pass user content into the renderer.
// @ts-expect-error liquid-gl 3.0.0 ships a browser ES module without declarations.
import liquidGL from 'liquid-gl'

// Only a decorative bitmap and empty, inert geometry are sent to the renderer.
type Lens = { destroy(): void; updateMetrics?(): void }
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
  if (bg || document.body.classList.contains('oled')) {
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

const webgl = !!document.createElement('canvas').getContext('webgl2')
const stage = document.createElement('div')
stage.className = 'hh-optics'
stage.ariaHidden = 'true'
stage.inert = true
document.body.append(stage)
const collect = () =>
  Array.from(document.querySelectorAll<HTMLElement>('.lens')).filter((p) => p.offsetWidth)
let panels = collect()
const makeProxies = () =>
  panels.map(() => {
    const proxy = document.createElement('span')
    proxy.className = 'hh-lens'
    return proxy
  })
let proxies = makeProxies()
let lenses: Lens[] = []
let revision = 0
let frame = 0
function align() {
  frame = 0
  if (!stage.contains(proxies[0])) return
  const geometry = panels.map(
    (p) => [p.getBoundingClientRect(), getComputedStyle(p).borderTopLeftRadius] as const,
  )
  // DOMRects are already zoomed. Convert back to the fixed stage's CSS coordinates.
  const scale = stage.currentCSSZoom || 1
  geometry.forEach(([r, radius], i) => {
    const proxy = proxies[i]
    Object.assign(proxy.style, {
      left: r.x / scale + 'px',
      top: r.y / scale + 'px',
      width: r.width / scale + 'px',
      height: r.height / scale + 'px',
      borderRadius: radius,
    })
    lenses[i]?.updateMetrics?.()
  })
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(align)
}
function refresh() {
  const ticket = ++revision
  root.dataset.optics = 'frost'
  lenses.forEach((l) => l.destroy())
  lenses = []
  stage.replaceChildren()
  paint()
  panels = collect()
  proxies = makeProxies()
  observer.disconnect()
  panels.forEach((p) => observer.observe(p))
  if (
    !panels.length ||
    reduce.matches ||
    opaque.matches ||
    contrast.matches ||
    document.hidden ||
    navigator.hardwareConcurrency < 4 ||
    !webgl
  )
    return
  try {
    stage.append(...proxies)
    align()
    const created = liquidGL({
      engine: 'webgl2',
      snapshot: '.hh-sky',
      target: '.hh-lens',
      zIndex: 1,
      reveal: 'none',
      on: {
        init() {
          if (ticket === revision) root.dataset.optics = 'liquid'
        },
      },
    })
    lenses = Array.isArray(created) ? created : created ? [created] : []
  } catch {
    stage.replaceChildren()
  }
}
const observer = new ResizeObserver(schedule)
panels.forEach((panel) => observer.observe(panel))
document.addEventListener('scroll', schedule, { passive: true, capture: true })
document.addEventListener('scrollend', schedule, { passive: true, capture: true })
window.addEventListener('pageshow', schedule)
document.fonts.ready.then(schedule)
document.addEventListener('animationend', schedule)
let settle: ReturnType<typeof setTimeout>
function renew() {
  schedule()
  clearTimeout(settle)
  settle = setTimeout(refresh, 180)
}
window.addEventListener('resize', renew)
document.addEventListener('visibilitychange', renew)
function changeTheme() {
  // A system color change updates both the media query and data-mode. Batch
  // those signals (and color-picker input) before recreating the GL worker.
  clearTimeout(settle)
  settle = setTimeout(refresh, 80)
}
new MutationObserver(changeTheme).observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-background'],
})
dark.addEventListener('change', changeTheme)
for (const media of [reduce, opaque, contrast]) media.addEventListener('change', renew)
void refresh()
