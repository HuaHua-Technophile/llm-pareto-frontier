;(() => {
  const system = matchMedia('(prefers-color-scheme: dark)')
  let mode
  try {
    mode = localStorage.getItem('frontier.theme')
  } catch {}
  const root = document.documentElement
  if (root.hasAttribute('data-directory')) {
    if (['light', 'dark', 'oled'].includes(mode)) root.dataset.theme = mode
  } else {
    if (!['light', 'dark', 'oled'].includes(mode)) mode = system.matches ? 'dark' : 'light'
    root.dataset.mode = mode
    root.classList.toggle('dark', mode !== 'light')
  }
})()
