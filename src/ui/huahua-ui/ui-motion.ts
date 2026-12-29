/** CSS media rules do not cancel running Web Animations. Share one preference
 * listener across navigation, dialog transitions and selection markers. */
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
const running = new Set<Animation>()

export function animateUI(target: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  if (reducedMotion.matches || document.hidden || !target.isConnected || !target.animate) return
  const animation = target.animate(frames, options)
  running.add(animation)
  const release = () => running.delete(animation)
  void animation.finished.then(release, release)
  return animation
}

function cancelMotion() {
  if (reducedMotion.matches || document.hidden)
    for (const animation of running) animation.cancel()
}

reducedMotion.addEventListener('change', cancelMotion)
document.addEventListener('visibilitychange', cancelMotion)
