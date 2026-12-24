import { enhanceScrollers } from './scrollbars'
import { forwardWheel } from './forward-wheel'
// The tool and static reference pages share the same decorative layer.
// @ts-expect-error liquid-gl 3.0.0 ships a browser ES module without declarations.
import liquidGL from 'liquid-gl'
import { createArtSurface } from './artwork'
import { createApp } from 'vue'
import ArtMenu from './ArtMenu.vue'

// Only a decorative bitmap and empty, inert geometry are sent to the renderer.
type Lens = {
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
if (menu) createApp(ArtMenu, { customColorKey: 'frontier.accent' }).mount(menu)
const surface = document.createElement('div')
const sky = document.createElement('canvas')
surface.className = 'hh-sky'
surface.ariaHidden = 'true'
surface.append(sky)
document.body.prepend(surface)

function night() {
  const scheme = getComputedStyle(document.documentElement)
    .colorScheme.replace(/\bonly\b/g, '')
    .trim()
  return scheme === 'dark' || (scheme !== 'light' && dark.matches)
}

const reader = document.querySelector<HTMLElement>('main.reader')!
const artwork = createArtSurface(surface, sky)
let resolution = 2
function oled() {
  return root.dataset.mode === 'oled' || root.dataset.theme === 'oled'
}
// Moving the snapshot target moves the texture coordinates used by liquidGL.
// No readback or per-scroll GPU texture upload is required.
function positionArtwork() {
  artwork.position(reader)
}
function paint() {
  const bg = oled() ? '#000' : getComputedStyle(document.body).getPropertyValue('--custom').trim()
  resolution = artwork.paint(
    Number(root.dataset.artwork || 0),
    night(),
    root.dataset.artColor ?? '-1',
    bg,
    reduce.matches,
  )
  positionArtwork()
}

// Only the fixed header uses a lens. Never snapshot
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
  // Tilt creates a second full-viewport mirror canvas on pointer entry.
  tilt: false,
  magnify: 1.15,
  interaction: 'none',
}
const header = document.querySelector<HTMLElement>('header.lens')
const proxy = document.createElement('span')
proxy.className = 'hh-lens'
let lens: Lens | undefined
if (header) new ResizeObserver(schedule).observe(header)
let revision = 0
let frame = 0
let settle: ReturnType<typeof setTimeout>
function clear() {
  revision++
  root.dataset.optics = 'frost'
  lens?.destroy()
  lens = undefined
  stage.replaceChildren()
}

function align() {
  frame = 0
  if (!header || !stage.contains(proxy)) return
  const scale = stage.currentCSSZoom || 1
  const rect = header.getBoundingClientRect()
  Object.assign(proxy.style, {
    left: rect.x / scale + 'px',
    top: rect.y / scale + 'px',
    width: rect.width / scale + 'px',
    height: rect.height / scale + 'px',
    borderRadius: getComputedStyle(header).borderTopLeftRadius,
  })
  lens?.updateMetrics()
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
  if (oled() || reduce.matches || opaque.matches || contrast.matches) return
  const ticket = revision
  if (!header) return
  stage.append(proxy)
  try {
    align()
    const dim = night()
    stage.dataset.tone = dim ? 'dark' : 'light'
    const tint = dim ? 'rgba(0, 0, 0, 0.32)' : 'rgba(255, 255, 255, 0.32)'
    const target = '.hh-optics > .hh-lens'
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
      ...frost,
      on: {
        init() {
          if (ticket === revision) root.dataset.optics = 'liquid'
        },
      },
    })
    lens = Array.isArray(created) ? created[0] : created
    const canvas = stage.querySelector('canvas')
    if (!canvas || !lens) {
      clear()
      return
    }
    const failed = () => {
      if (ticket === revision) clear()
    }
    lens.renderer?._backendReady
      ?.then((ready) => {
        if (!ready) failed()
      })
      .catch(failed)
    canvas.addEventListener('webglcontextlost', failed, { once: true })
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
forwardWheel(() => reader, 'header.lens,.desk', reduce, positionArtwork)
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
window.addEventListener('resize', () => {
  artwork.layout()
  positionArtwork()
  renew()
})
document.addEventListener('visibilitychange', () => (document.hidden ? clear() : renew()))
new MutationObserver(renew).observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'data-background', 'data-artwork', 'data-art-color'],
})
for (const media of [dark, reduce, opaque, contrast]) media.addEventListener('change', renew)
refresh()

enhanceScrollers()
