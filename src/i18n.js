const languages = {
  'zh-CN': '简体中文', en: 'English', es: 'Español', pt: 'Português',
  fr: 'Français', ja: '日本語', ru: 'Русский',
}
const chooser = document.getElementById('language')
for (const [key, label] of Object.entries(languages)) chooser.add(new Option(label, key))
let language = new URLSearchParams(location.search).get('lang')
if (!Object.hasOwn(languages, language)) {
  try { language = localStorage.getItem('frontier.lang') } catch {}
  if (!Object.hasOwn(languages, language)) language = 'zh-CN'
}
const languageQuery = () => language === 'zh-CN' && !location.search ? '' : '?lang=' + language

// Only change display text. The engine, form values and saved snapshots use stable keys.
function translate(text) {
  const dict = translations[language]
  if (!dict || !/[一-龥]/.test(text)) return text
  const key = text.trim()
  if (dict[key]) return text.replace(key, () => dict[key])
  return text.replace(/[一-龥]+/g, (word, i) => {
    const gap = language === 'ja' ? '' : ' '
    return (/[a-z0-9]/i.test(text.charAt(i-1)) ? gap : '') +
      (dict[word] || word) + (/[a-z0-9]/i.test(text.charAt(i+word.length)) ? gap : '')
  }).replaceAll('，', ', ').replaceAll('。', '. ').replaceAll('、', ', ')
}

// Keep originals for live language changes, including open dialogs and expanded tables.
const originals = new WeakMap()
function localize(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!originals.has(node) && !/[一-龥]/.test(node.data)) return
    if (!originals.has(node)) originals.set(node, node.data)
    node.data = translate(originals.get(node))
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style,textarea')) return
  for (const attr of ['aria-label', 'placeholder', 'title']) {
    const value = node.getAttribute(attr)
    if (!value) continue
    if (!originals.has(node)) originals.set(node, {})
    const attrs = originals.get(node)
    attrs[attr] ??= value
    node.setAttribute(attr, translate(attrs[attr]))
  }
  for (const child of node.childNodes) localize(child)
}
const languageObserver = new MutationObserver(records => {
  languageObserver.disconnect()
  for (const record of records)
    for (const node of record.addedNodes) localize(node)
  observeLanguage()
})
function observeLanguage() {
  languageObserver.observe(document.body, { childList: true, subtree: true })
  languageObserver.observe(document.querySelector('title'), { childList: true })
}
function applyLanguage() {
  languageObserver.disconnect()
  document.documentElement.lang = chooser.value = language
  document.getElementById('readme').href =
    'https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/README' +
    (language === 'en' ? '' : '.' + language) + '.md'
  for (const [name, label] of Object.entries({ ability:'能力证据', cost:'费用证据', decision:'采用方式与缺口' }))
    document.documentElement.style.setProperty('--' + name, JSON.stringify(translate(label)))
  const description = document.querySelector('meta[name="description"]')
  description.dataset.original ??= description.content
  description.content = translate(description.dataset.original)
  localize(document.body)
  localize(document.querySelector('title'))
  observeLanguage()
}
chooser.onchange = () => {
  language = chooser.value
  try { localStorage.setItem('frontier.lang', language) } catch {}
  try {
    const url = new URL(location.href)
    url.searchParams.set('lang', language)
    history.replaceState(null, '', url)
  } catch {}
  applyLanguage()
  toolbar()
}
applyLanguage()
