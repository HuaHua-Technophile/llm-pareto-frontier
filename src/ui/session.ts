import { createPinia, defineStore } from 'pinia'
import { shallowRef, computed, ref, watch, watchEffect } from 'vue'
import { makeView, initial, restore, presets, vector, dimensions, unique } from '../state.js'
import { evaluate, analyze } from '../engine.js'
import { aaView, aaTitle, aaRef } from '../aa.js'
import { records } from './data'
import { language, languages } from './language'
import { contrastAccent } from './accent'

export const pinia = createPinia()
const read = (key: string) => {
  try {
    return localStorage.getItem('frontier.' + key)
  } catch {
    return null
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem('frontier.' + key, value)
  } catch {
    /* private mode */
  }
}
export const standalone =
  location.protocol === 'file:' || location.pathname.endsWith('/llm-pareto-frontier.html')
const validColor = (value: string) => (/^#[\da-f]{6}$/i.test(value) ? value : '')
const ids = new Set([...records, ...aaRef].map((r) => r.id))
export const filterNames: Record<string, string> = {
  region: '地区',
  vendor: '厂商',
  model: '型号',
  effort: '档位',
  grade: '等级',
}
export function publicState(s: any, selection: Set<string>) {
  const base = initial(records) as any
  for (const k of Object.keys(base)) if (typeof base[k] !== 'object') base[k] = s[k]
  for (const g of dimensions)
    for (const key of Object.keys(base.w[g])) {
      base.w[g][key] = s.w[g][key]
      if (s.remember[g + '/' + key]) base.remember[g + '/' + key] = s.remember[g + '/' + key]
    }
  for (const k of ['strict', 'multi', 'estimates']) base.w[k] = s.w[k]
  for (const [i, c] of base.cards.entries()) {
    const card = s.cards[i]
    if (!Object.hasOwn(base.w.ab, card.bench) && card.bench !== '综合') continue
    for (const key of Object.keys(c))
      if (
        !filterNames[key] ||
        !card[key] ||
        (key === 'grade' && ['A', 'B', 'C', 'D', 'N/A'].includes(card[key])) ||
        [...records, ...aaRef].some((r) => r[key] === card[key])
      )
        c[key] = card[key]
  }
  base.selected = Array.from(selection).filter((id) => ids.has(id))
  return base
}
export const useSession = defineStore('research', () => {
  const rows = shallowRef(records),
    state = ref<any>(initial(records)),
    selected = ref(new Set<string>()),
    warning = ref('')
  const system = matchMedia('(prefers-color-scheme:dark)'),
    night = ref(system.matches)
  system.onchange = () => (night.value = system.matches)
  const theme = ref('system'),
    accent = ref(validColor(read('accent') || '')),
    background = ref(validColor(read('background') || ''))
  const paletteColor = ref(document.documentElement.style.getPropertyValue('--art-accent'))
  const activeAccent = computed(() => accent.value || paletteColor.value)
  function customAccent(value: string) {
    window.dispatchEvent(new CustomEvent('custom-accent', { detail: value }))
    accent.value = value
  }
  const page = computed<number>(() => state.value.tab),
    card = computed<any>(() => state.value.cards[page.value])
  const view = computed<any>(() =>
    card.value.bench === aaTitle
      ? aaView(state.value, page.value, analyze)
      : makeView(rows.value, state.value, page.value, evaluate, analyze),
  )
  // Compute the second chart lazily for paired display, export or audit.
  const views = computed<any[]>(() =>
    [0, 1].map((i) =>
      i === page.value
        ? view.value
        : state.value.cards[i].bench === aaTitle
          ? aaView(state.value, i, analyze)
          : makeView(rows.value, state.value, i, evaluate, analyze),
    ),
  )
  const ev = computed<any>(() =>
    evaluate(
      rows.value.filter((r) => r.effort !== 'ultra'),
      state.value.w,
    ),
  )
  const benches = computed(() => [
    '综合',
    aaTitle,
    ...unique(rows.value.filter((r) => page.value || r.vendor === 'OpenAI').map((r) => r.bench)),
  ])
  function clear() {
    card.value.missingOnly = false
    card.value.within = false
    for (const key in filterNames) card.value[key] = ''
  }
  function task(name: string) {
    for (const key in filterNames) card.value[key] = ''
    card.value.bench = name
    card.value.usd =
      name !== '综合' &&
      name !== aaTitle &&
      !rows.value.some((r) => r.bench === name && r.id === 'GPT-6.2 Sol · medium' && r.usd > 0)
  }
  function pick(id: string) {
    if (!selected.value.delete(id)) selected.value.add(id)
  }
  function preset(name: string) {
    const tasks: Record<string, string[]> = {
      综合均衡: ['综合', '综合'],
      编程开发: ['VB v4', 'LiveBench Coding'],
      Agent: ['ALE 1.1', 'LiveBench Agentic'],
      数理研究: ['LiveBench Reasoning', 'LiveBench Reasoning'],
      商业办公: ['Finance Agent v2.1', 'EMB v1.1'],
    }
    const s = state.value
    s.preset = name
    if (name === '自定义') return
    s.cards.forEach((c: any, i: number) => {
      c.bench = tasks[name][i]
      c.usd =
        c.bench !== '综合' &&
        !rows.value.some((r) => r.bench === c.bench && r.id === 'GPT-6.2 Sol · medium' && r.usd > 0)
    })
    s.w.ability = vector((presets as any)[name])
    if (s.linked) s.w.cost = { ...s.w.ability }
  }
  function reset() {
    state.value = { ...initial(rows.value), tab: page.value }
    selected.value.clear()
    warning.value = ''
  }
  function load(raw: string, shared = false) {
    const next = restore(raw, rows.value)
    const chosen = Array.isArray(next.selected) ? next.selected.filter((id: string) => ids.has(id)) : []
    delete next.selected
    next.tab = shared ? next.tab : page.value
    theme.value = next.theme
    state.value = next
    selected.value = new Set<string>(chosen)
    warning.value = ''
  }
  function init(props: { page: number; lang: string; base: string }) {
    window.addEventListener('palette-updated', () => {
      paletteColor.value = document.documentElement.style.getPropertyValue('--art-accent')
    })
    window.addEventListener('art-color', () => {
      accent.value = ''
    })
    window.addEventListener('art-background', () => {
      background.value = ''
    })
    const hash = location.hash
    state.value.tab = standalone ? Number(hash === '#global') : props.page
    const code =
      new URLSearchParams(location.search).get('lang') ||
      (props.lang !== 'zh' ? props.lang : read('lang'))
    language.value = code && Object.hasOwn(languages, code) ? code : 'zh-CN'
    const pref = read('theme')
    try {
      if (hash === '#aa') task(aaTitle)
      else if (hash.startsWith('#s=')) load(decodeURIComponent(hash.slice(3)), true)
      else if (read('v2')) load(read('v2')!)
      else if (!hash && read('v1')) {
        load(read('v1')!)
        state.value.cards = initial(records).cards
      }
    } catch {
      warning.value = '未识别保存的配置，已载入公开默认值。'
    }
    if (!hash.startsWith('#s=') && pref && ['system', 'light', 'dark', 'oled'].includes(pref))
      theme.value = pref
    watchEffect(() => {
      const mode = theme.value === 'system' ? (night.value ? 'dark' : 'light') : theme.value
      const root = document.documentElement
      state.value.theme = mode
      document.body.className = mode
      root.classList.toggle('dark', mode !== 'light')
      if (root.dataset.mode !== mode) root.dataset.mode = mode
      root.style.setProperty(
        '--accent',
        contrastAccent(
          activeAccent.value || (mode === 'light' ? '#007665' : '#5de0be'),
          mode !== 'light',
        ),
      )
      root.style.setProperty('--custom', background.value)
      if (root.dataset.background !== background.value) root.dataset.background = background.value
      write('theme', theme.value)
      write('accent', accent.value)
      write('background', background.value)
    })
    watchEffect(() => {
      document.documentElement.lang = language.value
      write('lang', language.value)
    })
    watch(
      [state, selected],
      () => {
        if (rows.value === records) write('v2', JSON.stringify(publicState(state.value, selected.value)))
      },
      { deep: true, immediate: true },
    )
    Object.defineProperties(window, {
      state: { get: () => JSON.parse(JSON.stringify(state.value)) },
      views: { get: () => views.value.map((v) => JSON.parse(JSON.stringify(v))) },
    })
  }
  return {
    rows,
    state,
    selected,
    view,
    views,
    ev,
    benches,
    card,
    page,
    warning,
    theme,
    accent,
    activeAccent,
    customAccent,
    background,
    init,
    pick,
    task,
    preset,
    clear,
    reset,
    load,
  }
})
