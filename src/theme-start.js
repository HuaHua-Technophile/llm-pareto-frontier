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
  const meta = document.querySelector('meta[name="color-scheme"]')
  function sync() {
    const current = root.dataset.theme || root.dataset.mode
    const dark = current ? current !== 'light' : system.matches
    meta.content = dark ? 'only dark' : 'only light'
  }
  sync()
  new MutationObserver(sync).observe(root, { attributeFilter: ['data-theme', 'data-mode'] })
  system.addEventListener('change', sync)
})()
