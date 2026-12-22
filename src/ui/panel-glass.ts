import { onBeforeUnmount } from 'vue'

type Lens = { destroy(): void; updateMetrics(): void; renderer?: { _backendReady?: Promise<boolean> } }
let sequence = 0

// Element Plus teleports its panels. Keep the decorative stage in the same
// stacking context, below the dialog, independent of its scrollable body.
export function usePanelGlass(selector: string) {
  const root = document.documentElement
  let dispose: (() => void) | undefined
  function close() {
    dispose?.()
    dispose = undefined
  }
  onBeforeUnmount(close)
  function open() {
    close()
    const panel = document.querySelector<HTMLElement>(selector)
    const overlay = panel?.closest<HTMLElement>('.el-overlay')
    if (!panel || !overlay) return
    const stage = document.createElement('div')
    const proxy = document.createElement('span')
    stage.className = 'panel-optics'
    stage.id = 'panel-optics-' + ++sequence
    stage.inert = true
    stage.ariaHidden = 'true'
    proxy.className = 'hh-lens'
    stage.append(proxy)
    overlay.prepend(stage)
    let lens: Lens | undefined
    let layoutFrame = 0
    let closed = false
    // An opened drawer can still be translating. Transform-only movement
    // doesn't notify ResizeObserver, so measure again after transitions.
    function settle() {
      cancelAnimationFrame(layoutFrame)
      layoutFrame = requestAnimationFrame(() => {
        if (closed) return
        align()
        if (panel!.getAnimations().some((animation) => animation.playState === 'running')) settle()
      })
    }
    function release() {
      delete panel!.dataset.opticalPanel
      lens?.destroy()
      lens = undefined
    }
    function align() {
      const box = panel!.getBoundingClientRect()
      const scale = stage.currentCSSZoom || 1
      Object.assign(proxy.style, {
        left: box.left / scale + 'px',
        top: box.top / scale + 'px',
        width: box.width / scale + 'px',
        height: box.height / scale + 'px',
        borderRadius: getComputedStyle(panel!).borderRadius,
      })
      lens?.updateMetrics()
    }
    function refresh() {
      release()
      const liquid = (window as Window & { liquidGL?: (options: object) => Lens }).liquidGL
      if (
        !liquid ||
        root.dataset.optics !== 'liquid' ||
        root.dataset.mode === 'oled' ||
        root.dataset.theme === 'oled'
      )
        return
      const dim = getComputedStyle(root).colorScheme.includes('dark')
      stage.dataset.tone = dim ? 'dark' : 'light'
      align()
      try {
        const active = liquid({
          target: '#' + stage.id + ' > .hh-lens',
          snapshot: '.hh-sky',
          resolution: Math.min(2, Math.sqrt(6000000 / (innerWidth * innerHeight))),
          zIndex: 1,
          refraction: 0.008,
          aberration: 0,
          bevelDepth: 0.08,
          bevelWidth: 0.15,
          frost: 4,
          shadow: false,
          specular: true,
          magnify: 1.15,
          tilt: false,
          interaction: 'none',
          reveal: 'none',
          tint: dim ? 'rgba(0,0,0,.32)' : 'rgba(255,255,255,.32)',
          on: {
            init(ready: Lens) {
              if (ready === lens) {
                align()
                panel!.dataset.opticalPanel = 'ready'
                settle()
              }
            },
          },
        })
        lens = active
        const canvas = stage.querySelector('canvas')
        if (!active?.renderer || !canvas) return release()
        const failed = () => {
          if (active === lens) release()
        }
        canvas.addEventListener('webglcontextlost', failed, { once: true })
        void active.renderer._backendReady?.then((ok) => {
          if (!ok) failed()
        }, failed)
      } catch {
        release()
      }
    }
    const size = new ResizeObserver(align)
    size.observe(panel)
    size.observe(stage)
    const changes = new MutationObserver(refresh)
    changes.observe(root, { attributes: true, attributeFilter: ['data-optics'] })
    overlay.addEventListener('scroll', align)
    panel.addEventListener('transitionend', settle)
    panel.addEventListener('animationend', settle)
    settle()
    dispose = () => {
      changes.disconnect()
      size.disconnect()
      closed = true
      cancelAnimationFrame(layoutFrame)
      panel.removeEventListener('transitionend', settle)
      panel.removeEventListener('animationend', settle)
      overlay.removeEventListener('scroll', align)
      release()
      stage.remove()
    }
    refresh()
  }
  return { open, close }
}
