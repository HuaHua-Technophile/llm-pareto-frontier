// Forward vertical wheel input from the fixed frame only. The browser owns
// scrolling in the reader, nested lists, form controls and popups.
export function forwardWheel(
  current: () => HTMLElement | null,
  frameSelector: string,
  reduce: MediaQueryList,
  syncBackground: () => void,
) {
  let frame = 0
  let panel: HTMLElement | null = null
  let position = 0
  let goal = 0
  let written = 0
  let previous = 0
  let velocity = 0

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    velocity = 0
    panel = null
  }

  function tick(now: number) {
    const el = panel
    if (!el || el !== current() || !el.isConnected || el.scrollTop !== written) return stop()
    goal = Math.min(goal, Math.max(0, el.scrollHeight - el.clientHeight))
    // Critically damped motion. Preserve velocity across consecutive notches,
    // keep subpixel progress, and never jump a whole notch after a slow frame.
    const dt = Math.min(36, Math.max(0, now - previous))
    previous = now
    const rate = 1 / 36
    const decay = Math.exp(-rate * dt)
    const offset = position - goal
    const step = (velocity + rate * offset) * dt
    velocity = (velocity - rate * step) * decay
    position = goal + (offset + step) * decay
    const done = Math.abs(position - goal) < 0.5
    el.scrollTop = done ? goal : position
    written = el.scrollTop
    syncBackground()
    if (done) stop()
    else frame = requestAnimationFrame(tick)
  }

  document.addEventListener(
    'wheel',
    (event) => {
      const el = current()
      const target = event.target
      if (
        !el ||
        !(target instanceof Element) ||
        el.contains(target) ||
        // Element Plus mounts drawers and their masks inside the fixed .desk.
        // Leave wheel input to the overlay, including at its scroll limits.
        target.closest('.el-overlay, [role="dialog"]') ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        target.closest('input,select,textarea,dialog,[contenteditable],[role=menu],[role=listbox]') ||
        !(target.matches('html,body') || target.closest(frameSelector))
      )
        return stop()

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientHeight : 1
      const distance = event.deltaY * unit
      if (reduce.matches) {
        stop()
        el.scrollTop += distance
        syncBackground()
        return
      }
      if (el !== panel || el.scrollTop !== written || distance * (goal - position) < 0) {
        stop()
        panel = el
        goal = position = written = el.scrollTop
        previous = performance.now()
      }
      goal = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, goal + distance))
      if (goal === position) return stop()
      if (!frame) frame = requestAnimationFrame(tick)
    },
    { passive: true },
  )
  document.addEventListener('pointerdown', stop, true)
  document.addEventListener('keydown', stop, true)
  document.addEventListener('visibilitychange', stop)
  reduce.addEventListener('change', () => {
    stop()
    const el = current()
    if (reduce.matches && el)
      el.scrollTo({ top: el.scrollTop, left: el.scrollLeft, behavior: 'instant' })
  })
}
