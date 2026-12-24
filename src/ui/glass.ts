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
  renderer?: {
    _backendReady?: Promise<boolean>
    backend?: { drawLens(lens: Lens, params: { stackRegion: unknown }): void }
    render(): void
  }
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

// Reuse a single renderer for the header and the visible portions of cards. Never snapshot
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
  tiltFactor: 0.5,
  tiltEase: 500,
  magnify: 1.15,
  interaction: 'none',
}
const header = document.querySelector<HTMLElement>('header.lens')
const proxy = document.createElement('span')
proxy.className = 'hh-lens hh-header'
let lens: Lens | undefined
const slots: { proxy: HTMLElement; lens: Lens }[] = []
let sheets: HTMLElement[] = []
const sheetSizes = new ResizeObserver(alignSheets)
function trackSheets() {
  sheetSizes.disconnect()
  sheets = Array.from(reader.querySelectorAll<HTMLElement>('.sheet'))
  for (const sheet of sheets) sheetSizes.observe(sheet)
  sheetSizes.observe(reader)
  alignSheets()
}
const sheetChanges = new MutationObserver((records) => {
  if (
    records.some((r) =>
      [...r.addedNodes, ...r.removedNodes].some(
        (n) => n instanceof HTMLElement && (n.matches('.sheet') || n.querySelector('.sheet')),
      ),
    )
  )
    trackSheets()
})
function createLens(target: string, fixed: boolean): Lens {
  const ticket = revision
  const dim = stage.dataset.tone === 'dark'
  const created = liquidGL({
    target,
    snapshot: '.hh-sky',
    zIndex: 1,
    resolution,
    aberration: 0,
    specular: true,
    reveal: 'none',
    draggable: false,
    helper: false,
    tint: dim ? 'rgba(0, 0, 0, 0.32)' : 'rgba(255, 255, 255, 0.32)',
    ...frost,
    tilt: fixed,
    shadow: fixed,
    on: {
      init() {
        if (fixed && ticket === revision) root.dataset.optics = 'liquid'
      },
    },
  })
  return Array.isArray(created) ? created[0] : created
}
// Scroll events already run before paint. Update all proxies, including vacated
// slots, before the renderer clears its transparent buffer and draws this frame.
function alignSheets() {
  if (!lens?.renderer) return
  const viewport = reader.getBoundingClientRect()
  const scale = stage.currentCSSZoom || 1
  const visible = sheets.flatMap((sheet) => {
    const r = sheet.getBoundingClientRect()
    const top = Math.max(r.top, viewport.top)
    const bottom = Math.min(r.bottom, viewport.bottom)
    if (bottom <= top || !r.width) return []
    return [
      {
        left: r.left / scale + 'px',
        top: top / scale + 'px',
        width: r.width / scale + 'px',
        height: (bottom - top) / scale + 'px',
        borderRadius: getComputedStyle(sheet).borderTopLeftRadius,
      },
    ]
  })
  try {
    for (let i = 0; i < Math.max(visible.length, slots.length); i++) {
      const shape = visible[i]
      if (!slots[i]) {
        const node = document.createElement('span')
        node.className = 'hh-lens hh-sheet'
        node.dataset.slot = String(i)
        Object.assign(node.style, shape)
        stage.append(node)
        const card = createLens('.hh-optics > .hh-sheet[data-slot="' + i + '"]', false)
        slots.push({ proxy: node, lens: card })
      } else {
        Object.assign(slots[i].proxy.style, shape || { width: '0px', height: '0px' })
      }
    }
    lens.renderer.render()
  } catch {
    clear()
  }
}
function syncTilt() {
  header?.style.setProperty('--lens-transform', proxy.style.transform)
}
const transforms = new MutationObserver(syncTilt)
if (header) new ResizeObserver(schedule).observe(header)
let revision = 0
let frame = 0
let settle: ReturnType<typeof setTimeout>
function clear() {
  revision++
  root.dataset.optics = 'frost'
  transforms.disconnect()
  sheetChanges.disconnect()
  sheetSizes.disconnect()
  sheets = []
  for (const slot of slots.splice(0)) slot.lens.destroy()
  header?.style.removeProperty('--lens-transform')
  lens?.destroy()
  proxy.style.removeProperty('transform')
  lens = undefined
  stage.replaceChildren()
}

function align() {
  frame = 0
  if (!header || !stage.contains(proxy)) return
  const scale = stage.currentCSSZoom || 1
  // Measure the resting box so the tilt never feeds back into lens geometry.
  header.style.removeProperty('--lens-transform')
  const rect = header.getBoundingClientRect()
  syncTilt()
  Object.assign(proxy.style, {
    left: rect.x / scale + 'px',
    top: rect.y / scale + 'px',
    width: rect.width / scale + 'px',
    height: rect.height / scale + 'px',
    borderRadius: getComputedStyle(header).borderTopLeftRadius,
  })
  lens?.updateMetrics()
  alignSheets()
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
    lens = createLens('.hh-optics > .hh-header', true)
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
        if (!ready) return failed()
        if (ticket !== revision) return
        // liquid-gl 3.0.0 expands the sample region beyond each lens and
        // copies its neighbours, even for disjoint cards. All our lenses are
        // siblings, so sample the artwork only, on both WebGL and WebGPU.
        const backend = lens?.renderer?.backend
        if (backend?.drawLens) {
          const draw = backend.drawLens.bind(backend)
          backend.drawLens = (target, params) => {
            params.stackRegion = null
            draw(target, params)
          }
        }
      })
      .catch(failed)
    canvas.addEventListener('webglcontextlost', failed, { once: true })
    transforms.observe(proxy, { attributes: true, attributeFilter: ['style'] })
    trackSheets()
    sheetChanges.observe(reader, { subtree: true, childList: true })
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
reader.addEventListener(
  'scroll',
  () => {
    positionArtwork()
    alignSheets()
  },
  { passive: true },
)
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
