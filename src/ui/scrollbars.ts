import { OverlayScrollbars } from 'overlayscrollbars'
import 'overlayscrollbars/overlayscrollbars.css'

// Keep the same scroll owner for anchors, background position, chart pointer
// coordinates and sticky table cells. Element Plus already manages its lists.
const targets =
  'main.reader,.directory-links,.ranklist,.scroll,.gate-scroll,.plot-scroll,.plot-legend,.choices,.el-drawer__body,.el-dialog'
export function enhanceScrollers() {
  const forced = matchMedia('(forced-colors: active)')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const touch = matchMedia('(hover: none)')
  const instances = new Map<HTMLElement, OverlayScrollbars>()
  const autoHide = () => (reduce.matches || touch.matches ? 'never' : 'leave')
  function add(el: HTMLElement) {
    if (forced.matches || instances.has(el) || !el.isConnected) return
    try {
      const instance = OverlayScrollbars(
        { target: el, elements: { viewport: el } },
        {
          overflow: {
            x: el.matches('.scroll,.gate-scroll,.plot-scroll,.directory-links') ? 'scroll' : 'hidden',
            y: el.matches('.plot-scroll,.directory-links') ? 'hidden' : 'scroll',
          },
          scrollbars: { theme: 'os-theme-dark os-pareto', autoHide: autoHide(), autoHideDelay: 550 },
        },
      )
      if (OverlayScrollbars.valid(instance)) instances.set(el, instance)
    } catch {
      OverlayScrollbars(el)?.destroy()
    }
  }
  function visit(node: Node) {
    if (!(node instanceof HTMLElement) || node.closest('.os-scrollbar,.el-scrollbar,.art-popup')) return
    if (node.matches(targets)) add(node)
    node.querySelectorAll<HTMLElement>(targets).forEach(add)
  }
  function prune() {
    for (const [el, instance] of instances)
      if (forced.matches || !el.isConnected) {
        instances.delete(el)
        instance.destroy()
      }
  }
  forced.addEventListener('change', () => {
    prune()
    visit(document.body)
  })
  for (const media of [reduce, touch])
    media.addEventListener('change', () => {
      for (const instance of instances.values())
        instance.options({ scrollbars: { autoHide: autoHide() } })
    })
  new MutationObserver((records) => {
    prune()
    for (const record of records) record.addedNodes.forEach(visit)
  }).observe(document.body, { childList: true, subtree: true })
  visit(document.body)
}
