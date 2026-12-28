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
  options: { tilt: boolean; shadow: boolean }
  setTint(value: string): void
  setTilt(value: boolean): void
  revealTypeIndex: number
  _revealProgress: number
  _fluid?: unknown
  renderer?: {
    _backendReady?: Promise<boolean>
    backend?: { drawLens(lens: Lens, params: { stackRegion: unknown; shadow: boolean }): void }
    render(): void
  }
  destroy(): void
  updateMetrics(): void
}
const dark = matchMedia('(prefers-color-scheme: dark)')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const opaque = matchMedia('(prefers-reduced-transparency: reduce)')
const contrast = matchMedia('(forced-colors: active)')
const hover = matchMedia('(hover: hover) and (pointer: fine)')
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
  if (!oled() && !opaque.matches && !contrast.matches) artwork.position(reader)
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
  interactionStrength: 0.5,
  interactionRadius: 0.35,
  interactionViscosity: 0.65,
}
const strip = {
  refraction: 0.007,
  bevelDepth: 0.084,
  bevelWidth: 0.108,
  frost: 4.2,
  tiltFactor: 5,
  tiltEase: 400,
  magnify: 1.3,
  interaction: 'none',
  interactionStrength: 5,
  interactionRadius: 2.4,
  interactionViscosity: 0.5,
}
const summary = {
  refraction: 0.1,
  bevelDepth: 0.037,
  bevelWidth: 0.027,
  frost: 1,
  tiltFactor: 5,
  tiltEase: 400,
  magnify: 1.3,
  interaction: 'fluid',
  interactionStrength: 0.18,
  interactionRadius: 0.48,
  interactionViscosity: 0.5,
}
function isStrip({ width, height }: DOMRect) {
  return height > 0 && height <= 160 && width >= 4 * height
}
function tint(slim: boolean) {
  if (slim) return 'rgba(0,0,0,0.02)'
  return stage.dataset.tone === 'dark' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(255, 255, 255, 0.32)'
}
function updateMaterial(item: Lens, node: HTMLElement, slim: boolean, fixed: boolean, compact = false) {
  const material = slim ? 'strip' : compact ? 'summary' : 'normal'
  if (node.dataset.material === material) return
  node.dataset.material = material
  Object.assign(item.options, slim ? strip : compact ? summary : frost, {
    reveal: compact ? 'fade' : 'none',
  })
  item.revealTypeIndex = compact ? 1 : 0
  item._revealProgress = 1
  item._fluid = null
  item.setTint(tint(slim))
  if (fixed) item.setTilt(!slim && hover.matches)
  // Scroll shadows belong to the card, not the viewport. Do not call setShadow
  // here: it allocates a detached, absolutely positioned shadow on the stage.
  else item.options.shadow = slim || compact
}
const header = document.querySelector<HTMLElement>('header.lens')
const proxy = document.createElement('span')
proxy.className = 'hh-lens hh-header'
let lens: Lens | undefined
type Slot = { proxy: HTMLElement; lens: Lens; source?: HTMLElement; fade?: number }
const slots: Slot[] = []
const shown = new WeakSet<HTMLElement>()
// The built-in fade restarts every lens in the shared renderer. Drive only the
// incoming summary and cancel its animation when its slot changes ownership.
function syncReveal(slot: Slot, card?: HTMLElement) {
  if (slot.source === card) return
  slot.source = card
  if (slot.fade !== undefined) cancelAnimationFrame(slot.fade)
  slot.fade = undefined
  slot.lens._revealProgress = 1
  slot.lens._fluid = null
  if (!card || shown.has(card)) return
  shown.add(card)
  const start = performance.now()
  function fade() {
    const value = Math.max(0.001, Math.min(1, (performance.now() - start) / 1000))
    slot.lens._revealProgress = value
    slot.fade = value < 1 ? requestAnimationFrame(fade) : undefined
  }
  fade()
}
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
function createLens(target: string, fixed: boolean, slim: boolean): Lens {
  const ticket = revision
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
    tint: tint(slim),
    ...(slim ? strip : frost),
    tilt: fixed && !slim && hover.matches,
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
    const slim = isStrip(r)
    const compact =
      !slim &&
      r.width <= 480 &&
      r.height <= 220 &&
      sheet.matches('.overview-note, #selection:not(:has(table, button)), .directory-summary')
    sheet.toggleAttribute('data-strip', slim)
    sheet.toggleAttribute('data-summary', compact)
    const top = Math.max(r.top, viewport.top)
    const bottom = Math.min(r.bottom, viewport.bottom)
    if (bottom <= top || !r.width) return []
    return [
      {
        slim,
        compact,
        sheet,
        style: {
          left: r.left / scale + 'px',
          top: top / scale + 'px',
          width: r.width / scale + 'px',
          height: (bottom - top) / scale + 'px',
          borderRadius: getComputedStyle(sheet).borderTopLeftRadius,
        },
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
        Object.assign(node.style, shape.style)
        stage.append(node)
        const card = createLens('.hh-optics > .hh-sheet[data-slot="' + i + '"]', false, shape.slim)
        slots.push({ proxy: node, lens: card })
      } else {
        Object.assign(slots[i].proxy.style, shape?.style || { width: '0px', height: '0px' })
      }
      if (shape) updateMaterial(slots[i].lens, slots[i].proxy, shape.slim, false, shape.compact)
      syncReveal(slots[i], shape?.compact ? shape.sheet : undefined)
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
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  root.dataset.optics = 'frost'
  transforms.disconnect()
  sheetChanges.disconnect()
  sheetSizes.disconnect()
  sheets = []
  for (const slot of slots.splice(0)) {
    syncReveal(slot)
    slot.lens.destroy()
  }
  header?.style.removeProperty('--lens-transform')
  header?.removeAttribute('data-strip')
  delete proxy.dataset.material
  delete root.dataset.glassTone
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
  const slim = isStrip(rect)
  header.toggleAttribute('data-strip', slim)
  if (lens) updateMaterial(lens, proxy, slim, true)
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
  clearTimeout(settle)
  clear()
  if (document.hidden) return
  if (oled() || opaque.matches || contrast.matches) {
    sky.width = sky.height = 1
    if (oled()) {
      const ctx = sky.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, 1, 1)
      }
    }
    return
  }
  paint()
  if (reduce.matches) return
  const ticket = revision
  if (!header) return
  stage.append(proxy)
  try {
    align()
    const dim = night()
    stage.dataset.tone = dim ? 'dark' : 'light'
    root.dataset.glassTone = stage.dataset.tone
    const slim = header.hasAttribute('data-strip')
    proxy.dataset.material = slim ? 'strip' : 'normal'
    lens = createLens('.hh-optics > .hh-header', true, slim)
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
            if (target !== lens) params.shadow = false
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
  const sizeDock = () => {
    const height = dock.offsetHeight + 'px'
    if (root.style.getPropertyValue('--dock-height') !== height)
      root.style.setProperty('--dock-height', height)
  }
  new ResizeObserver(() => requestAnimationFrame(sizeDock)).observe(dock)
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
const observeExtent = (child: Node) => {
  if (child instanceof Element && !child.matches('.os-scrollbar')) extent.observe(child)
}
for (const child of reader.children) observeExtent(child)
new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.removedNodes) if (node instanceof Element) extent.unobserve(node)
    for (const node of record.addedNodes) observeExtent(node)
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
  if (!oled() && !opaque.matches && !contrast.matches) artwork.layout()
  positionArtwork()
  renew()
})
document.addEventListener('visibilitychange', () => (document.hidden ? clear() : renew()))
new MutationObserver(() => {
  if (oled()) refresh()
  else renew()
}).observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'data-background', 'data-artwork', 'data-art-color'],
})
dark.addEventListener('change', renew)
for (const media of [reduce, opaque, contrast, hover]) media.addEventListener('change', refresh)
refresh()

enhanceScrollers()
