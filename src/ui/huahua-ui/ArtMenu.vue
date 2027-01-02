<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { getFocusIntent } from 'element-plus/es/components/roving-focus-group/index'
import { animateUI, reducedMotion as reduce } from './ui-motion'
import { artNames, artworkOrder, randomArtwork, prepareArtwork, drawArtwork, colorOrder, artColors as colors } from './artwork'

import { contrastAccent } from './accent'
const props = defineProps<{ customColorKey?: string }>()
const root = document.documentElement
const words = {
  zh: [
    '主题色',
    '背景',
    '恢复默认',
    '关闭',
    'OLED 模式使用纯黑背景',
    '蓝莓 湖蓝 松绿 青碧 琥珀 珊瑚 玫红 葡萄 靛紫 石墨 鎏金 青柠',
  ],
  en: [
    'Theme color',
    'Background',
    'Reset',
    'Close',
    'OLED uses a pure black background',
    'Blue Cyan Pine Teal Amber Coral Rose Grape Indigo Graphite Gold Lime',
  ],
  ja: [
    'テーマカラー',
    '背景',
    '初期設定',
    '閉じる',
    'OLED では黒い背景を使用します',
    '青 水色 松 緑 琥珀 珊瑚 薔薇 葡萄 藍 黒鉛 黄金 ライム',
  ],
  es: [
    'Color del tema',
    'Fondo',
    'Restablecer',
    'Cerrar',
    'OLED usa un fondo negro puro',
    'Azul Cian Pino Turquesa Ámbar Coral Rosa Uva Índigo Grafito Oro Lima',
  ],
  pt: [
    'Cor do tema',
    'Fundo',
    'Restaurar',
    'Fechar',
    'OLED usa fundo preto puro',
    'Azul Ciano Pinho Turquesa Âmbar Coral Rosa Uva Índigo Grafite Ouro Lima',
  ],
  fr: [
    'Couleur du thème',
    'Fond',
    'Réinitialiser',
    'Fermer',
    'Le fond OLED est noir pur',
    'Bleu Cyan Sapin Turquoise Ambre Corail Rose Raisin Indigo Graphite Or Citron',
  ],
  ru: [
    'Цвет темы',
    'Фон',
    'Сбросить',
    'Закрыть',
    'OLED использует чёрный фон',
    'Синий Голубой Хвойный Бирюзовый Янтарь Коралл Роза Виноград Индиго Графит Золото Лайм',
  ],
}
const storage = (k: string, max: number, fallback: number) => {
  try {
    const v = localStorage.getItem(k)
    if (v && /^(0|[1-9]\d*)$/.test(v) && +v < max) return +v
  } catch {
    /* browsing without storage */
  }
  return fallback
}
const save = (k: string, v: number) => {
  try {
    if (v < 0) localStorage.removeItem(k)
    else localStorage.setItem(k, String(v))
  } catch {
    /* session only */
  }
}
const remember = ref(Boolean(storage('art-remember', 2, 0)))
function initialArtwork() {
  // Remounting the menu during navigation must not reshuffle this document.
  const current = Number(root.dataset.artwork)
  if (Number.isInteger(current) && current >= 0 && current < artNames.length) return current
  if (remember.value) return storage('journal-art', artNames.length, 0)
  let previous = -1
  try {
    previous = Number(sessionStorage.getItem('art-last') ?? -1)
  } catch { /* storage unavailable */ }
  return randomArtwork(previous)
}
let fallingBack = false
const active = ref(initialArtwork())
const order = artworkOrder(active.value)
watch(active, (index) => {
  try {
    sessionStorage.setItem('art-last', String(index))
  } catch { /* storage unavailable */ }
  if (remember.value && !fallingBack) save('journal-art', index)
}, { immediate: true, flush: 'sync' })
function toggleRemember(value: boolean) {
  remember.value = value
  if (value) save('journal-art', active.value)
  save('art-remember', Number(value))
}
const accent = ref(storage('art-accent', colors.length, -1))
const lang = ref(root.lang)
const otherNames: Record<string, string[]> = {
  ja: '潮の絹|磁器の花|霧の山|星環|オーロラ|夕日の湾|星の軌跡|花の草原|砂丘|青磁|雨の窓|流氷|睡蓮|ネオン港|竹林|月と雲海|雪峰と松林|深海のクラゲ|青海波|熱気球|紙の谷|錦鯉|日食|薔薇窓|岬の灯台|天灯|ガラスの泡|扇子|白い砂浜|タンポポ|等高線|水晶|天文台|夕暮れの塔|土星|藤の花|黄金の街|オウムガイ|蛍の森|雪の村|墨絵の川|青緑山水|金箔の崖|月下の松林|極光の雪原|雲海の朝日|深海の光|夕暮れの森|モールガラス|屈折|分光|水の光|絹の流れ|液体金属|極光のベール|真珠の陶器|星雲の塵|渦巻銀河|降着円盤|星の雲海|氷晶ガラス|虹色の玉|葉の露|水銀|青い泡|珊瑚のプリズム|翡翠の網|青い曲面|翡翠の玉|淡い玉ぼけ|琥珀の輪|星の輝き|蜂蜜の結晶|虹の泡|海の絹|薄荷の絹|水晶の糸|音の波|ネオンの弦|虹の渦'.split(
    '|',
  ),
  es: 'Seda marina|Porcelana|Niebla|Órbitas|Aurora|Ocaso|Estelas|Pradera|Dunas|Celadón|Lluvia|Témpanos|Nenúfares|Neón|Bambú|Mar de nubes|Pinos alpinos|Medusas|Seigaiha|Globos|Valle de papel|Estanque koi|Eclipse solar|Rosetón|Faro|Farolillos|Burbujas|Abanicos|Arena blanca|Dientes de león|Curvas de nivel|Prisma|Observatorio|Pagoda|Saturno|Glicinas|Ciudad dorada|Nautilo|Luciérnagas|Aldea nevada|Río de tinta|Montes de jade|Rocas doradas|Pinos lunares|Nieve polar|Amanecer|Luz abisal|Bosque al ocaso|Vidrio estriado|Refracción|Espectro|Luz acuática|Seda fluida|Metal líquido|Velo polar|Nácar|Polvo estelar|Galaxia espiral|Disco de acreción|Mar celeste|Vidrio helado|Burbuja de ópalo|Rocío|Mercurio|Burbujas azules|Prisma coral|Red esmeralda|Velo azul|Orbe de jade|Bokeh|Anillos de ámbar|Destello|Cristal miel|Iris|Seda marina|Seda menta|Hilos de cristal|Pulso|Cuerdas de neón|Vórtice'.split(
    '|',
  ),
  pt: 'Seda das marés|Porcelana|Neblina|Órbitas|Aurora|Pôr do sol|Rastros|Prado|Dunas|Celadon|Chuva|Gelo|Nenúfares|Néon|Bambu|Mar de nuvens|Pinhal alpino|Medusas|Seigaiha|Balões|Vale de papel|Lago de carpas|Eclipse solar|Rosácea|Farol|Lanternas|Bolhas|Leques|Areia branca|Dentes-de-leão|Curvas de nível|Prisma|Observatório|Pagode|Saturno|Glicínias|Cidade dourada|Náutilo|Pirilampos|Vila nevada|Rio de tinta|Montes de jade|Penhascos dourados|Pinheiros ao luar|Neve polar|Amanhecer|Luz abissal|Bosque ao anoitecer|Vidro canelado|Refração|Espectro|Luz aquática|Seda fluida|Metal líquido|Véu polar|Nácar|Poeira estelar|Galáxia espiral|Disco de acreção|Mar celeste|Vidro gelado|Bolha de opala|Orvalho|Mercúrio|Bolhas azuis|Prisma coral|Rede esmeralda|Véu azul|Orbe de jade|Bokeh|Anéis de âmbar|Brilho|Cristal de mel|Íris|Seda marinha|Seda de menta|Fios de cristal|Pulso|Cordas de néon|Vórtice'.split(
    '|',
  ),
  fr: 'Soie marine|Porcelaine|Brume|Orbites|Aurore|Crépuscule|Étoiles|Prairie|Dunes|Céladon|Pluie|Banquise|Nénuphars|Néons|Bambou|Mer de nuages|Pins alpins|Méduses|Seigaiha|Montgolfières|Vallée de papier|Bassin de carpes|Éclipse solaire|Rosace|Phare|Lanternes|Bulles|Éventails|Sable blanc|Pissenlits|Courbes de niveau|Prisme|Observatoire|Pagode|Saturne|Glycine|Cité dorée|Nautile|Lucioles|Village enneigé|Rivière à l’encre|Monts de jade|Falaises dorées|Pins au clair de lune|Neige polaire|Aube|Lueur abyssale|Bois du soir|Verre strié|Réfraction|Spectre|Lumière aquatique|Soie fluide|Métal liquide|Voile polaire|Nacre|Poussière d’étoiles|Galaxie spirale|Disque d’accrétion|Mer céleste|Verre givré|Bulle d’opale|Rosée|Mercure|Bulles bleues|Prisme corail|Maille émeraude|Voile bleu|Orbe de jade|Bokeh|Anneaux d’ambre|Éclat|Cristal de miel|Iris|Soie marine|Soie menthe|Fils de cristal|Impulsion|Cordes néon|Vortex'.split(
    '|',
  ),
  ru: 'Шёлк|Фарфор|Туман|Орбиты|Сияние|Закат|Звёзды|Луг|Дюны|Селадон|Дождь|Льдины|Кувшинки|Неон|Бамбук|Облака|Горные сосны|Медузы|Сэйгайха|Аэростаты|Бумажная долина|Карпы кои|Затмение|Витраж|Маяк|Фонарики|Пузыри|Веера|Белый песок|Одуванчики|Изолинии|Кристалл|Обсерватория|Пагода|Сатурн|Глициния|Золотой город|Наутилус|Светлячки|Снежная деревня|Река тушью|Нефритовые горы|Золотые скалы|Лунные сосны|Полярный снег|Рассвет|Свет глубин|Сумеречный лес|Рифлёное стекло|Преломление|Спектр|Каустика|Поток шёлка|Жидкий металл|Сияние|Перламутр|Звёздная пыль|Спиральная галактика|Диск аккреции|Море звёзд|Ледяное стекло|Опаловый пузырь|Роса|Ртуть|Синие пузыри|Коралл|Изумрудная сеть|Голубая вуаль|Нефритовый шар|Боке|Янтарные кольца|Блик|Медовые грани|Ирис|Морской шёлк|Мятный шёлк|Хрустальные нити|Пульс|Неоновые струны|Вихрь'.split(
    '|',
  ),
}
const labels = computed(() => words[lang.value.split('-')[0] as keyof typeof words] || words.en)
const system = matchMedia('(prefers-color-scheme: dark)')
const dim = ref(false)
const oled = ref(false)
const solidBackground = ref(false)
const opened = ref(false)
const popup = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()
const colorStop = ref(accent.value)
const backgroundStop = ref(active.value)
const backgroundNames = computed(() =>
  otherNames[lang.value.split('-')[0]] ?? artNames.map(pair => pair[lang.value.startsWith('zh') ? 0 : 1]),
)

// Keep Tab for moving between groups. Exploring a preview must not repaint
// the whole site until the user confirms with Enter, Space or a click.
function moveFocus(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return
  const intent = getFocusIntent(event)
  const group = event.currentTarget
  const item = event.target
  if (!intent || !(group instanceof HTMLElement) || !(item instanceof HTMLButtonElement)) return
  event.preventDefault()
  const buttons = Array.from(group.querySelectorAll('button'))
  const index = buttons.indexOf(item)
  const last = buttons.length - 1
  let step = 1
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    // AUTO spans both rows on touch screens. Read the actual grid after resize.
    const grid = group.querySelector('.art-swatches') ?? group
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
    if (item.parentElement === grid && columns < grid.childElementCount) step = columns
  }
  const next = intent === 'first' ? 0 : intent === 'last' ? last
    : index + (intent === 'prev' ? -step : step)
  buttons[Math.max(0, Math.min(last, next))].focus()
}
function locateBackground() {
  const item = popup.value?.querySelector<HTMLButtonElement>('.art-gallery button[aria-pressed=true]')
  item?.focus({ preventScroll: true })
  item?.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'instant' : 'smooth' })
}

const follow = ref(Boolean(storage('art-follow', 2, 0)))
const rememberLabels: Record<string, string> = {
  zh: '记住背景', en: 'Remember background', ja: '背景を記憶', es: 'Recordar fondo',
  pt: 'Lembrar fundo', fr: 'Mémoriser le fond', ru: 'Запомнить фон',
}
const followLabels = computed(() => {
  const names: Record<string, string[]> = {
    zh: ['跟随系统主题色', '背景跟随主题色', '跟随主题色'],
    en: ['Use system accent', 'Tint background with theme color', 'Match theme'],
    ja: ['システムのアクセントカラーを使う', '背景にテーマカラーを反映', 'テーマ色に連動'],
    es: ['Usar el color del sistema', 'Teñir el fondo con el color del tema', 'Color del tema'],
    pt: ['Usar a cor do sistema', 'Aplicar a cor do tema ao fundo', 'Cor do tema'],
    fr: [
      'Utiliser la couleur du système',
      'Teinter le fond avec la couleur du thème',
      'Couleur du thème',
    ],
    ru: ['Цвет системы', 'Окрашивать фон в цвет темы', 'В цвет темы'],
  }
  return names[lang.value.split('-')[0]] || names.en
})
const systemColor = ref('')
const tint = ref('-1')
const custom = ref('')
const colorNames = computed(() => labels.value[5].split(' '))
const colorName = computed(() => custom.value || (accent.value < 0 ? followLabels.value[0] : colorNames.value[accent.value]))
try {
  const stored = (props.customColorKey && localStorage.getItem(props.customColorKey)) || ''
  if (/^#[a-f0-9]{6}$/i.test(stored)) custom.value = stored
} catch {
  /* session only */
}
// Resolve the browser's system color to sRGB for canvas and chart consumers.
function readAccent() {
  const fallback = colors[0][Number(dim.value)]
  if (!CSS.supports('color', 'AccentColor')) return fallback
  const probe = document.createElement('span')
  probe.style.cssText = 'position:fixed;visibility:hidden;color:AccentColor!important'
  root.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
  if (!rgb) return fallback
  return contrastAccent(
    '#' +
      rgb
        .slice(1)
        .map((v) => Number(v).toString(16).padStart(2, '0'))
        .join(''),
    dim.value,
  )
}
function update() {
  lang.value = root.lang
  const scheme = getComputedStyle(root)
    .colorScheme.replace(/\bonly\b/g, '')
    .trim()
  dim.value = scheme === 'dark' || (scheme !== 'light' && system.matches)
  oled.value = (root.dataset.mode || root.dataset.theme) === 'oled'
  solidBackground.value = Boolean(root.dataset.background)
  systemColor.value = readAccent()
  const color =
    custom.value || (accent.value < 0 ? systemColor.value : colors[accent.value][Number(dim.value)])
  root.style.setProperty('--art-accent', contrastAccent(color, dim.value))
  tint.value = follow.value ? custom.value || (accent.value < 0 ? color : String(accent.value)) : '-1'
  if (root.dataset.artColor !== tint.value) root.dataset.artColor = tint.value
  window.dispatchEvent(new Event('palette-updated'))
}
function toggleFollow(value: boolean) {
  follow.value = value
  save('art-follow', Number(value))
  update()
}
function resetPalette() {
  colorStop.value = -1
  toggleRemember(false)
  save('journal-art', 0)
  follow.value = false
  save('art-follow', 0)
  chooseColor(-1)
  chooseArt(0)
}
function chooseColor(i: number) {
  custom.value = ''
  accent.value = i
  save('art-accent', i)
  update()
  window.dispatchEvent(new Event('art-color'))
}
const loadingId = ref<number>()
let selection = 0
function chooseArt(i: number, initial = false) {
  const ticket = ++selection
  loadingId.value = undefined
  if (!initial && active.value === i && root.dataset.artwork === String(i) && !root.dataset.background) return
  function apply() {
    if (ticket !== selection) return
    loadingId.value = undefined
    backgroundStop.value = active.value = i
    if (root.dataset.artwork !== String(i)) root.dataset.artwork = String(i)
    if (!initial) window.dispatchEvent(new Event('art-background'))
  }
  const pending = prepareArtwork(i)
  if (!pending) return apply()
  loadingId.value = i
  void pending.then(apply, () => {
    if (ticket !== selection) return
    loadingId.value = undefined
    if (initial) {
      // Keep the saved choice for next time if the network fails.
      fallingBack = true
      active.value = backgroundStop.value = 0
      fallingBack = false
      root.dataset.artwork = '0'
    }
    popup.value?.querySelector(`[data-art-id="${i}"] canvas`)?.setAttribute('data-error', '')
  })
}
function forgetColor(event: Event) {
  const value = (event as CustomEvent<string>).detail
  if (value && (typeof value !== 'string' || !/^#[a-f0-9]{6}$/i.test(value))) return
  custom.value = value || ''
  accent.value = -1
  save('art-accent', -1)
  update()
}
window.addEventListener('custom-accent', forgetColor)
// Only keep visible and near-visible work. Do not paint the entire batch on the opening frame.
let cancelPreviews = () => {}
watch([opened, oled, dim, tint], (_, __, cleanup) => {
  const root = popup.value?.querySelector<HTMLElement>('.art-content')
  if (!opened.value || oled.value || !root || closing) return
  const variant = String(dim.value) + ':' + tint.value
  const pending = new Set<HTMLCanvasElement>()
  const visible = new Set<HTMLCanvasElement>()
  let frame = 0
  let stopped = false
  function enqueue(canvas: HTMLCanvasElement) {
    if (stopped || !visible.has(canvas) || canvas.dataset.variant === variant) return
    pending.add(canvas)
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function paint() {
    frame = 0
    const start = performance.now()
    for (const canvas of pending) {
      pending.delete(canvas)
      drawArtwork(canvas, Number(canvas.dataset.artId), dim.value, tint.value, true)
      delete canvas.dataset.error
      canvas.dataset.variant = variant
      if (performance.now() - start >= 4) break
    }
    if (pending.size) frame = requestAnimationFrame(paint)
  }
  const observer = new IntersectionObserver(entries => {
    if (stopped) return
    for (const {target, isIntersecting} of entries) {
      if (!(target instanceof HTMLCanvasElement)) continue
      if (!isIntersecting) {
        pending.delete(target)
        visible.delete(target)
        continue
      }
      visible.add(target)
      const request = prepareArtwork(Number(target.dataset.artId), true)
      if (request) void request.then(() => enqueue(target), () => { if (!stopped) target.dataset.error = '' })
      else enqueue(target)
    }
  }, { root, rootMargin: '44px 0px' })
  root.querySelectorAll('.art-gallery canvas').forEach(canvas => observer.observe(canvas))
  cancelPreviews = () => {
    stopped = true
    cancelAnimationFrame(frame)
    observer.disconnect()
    visible.clear()
    pending.clear()
    cancelPreviews = () => {}
  }
  cleanup(cancelPreviews)
}, { flush: 'post' })
// The trigger moves while the header settles. Re-anchor only on open and viewport resize.
function position() {
  if (!opened.value || !popup.value || !trigger.value) return
  const r = trigger.value.getBoundingClientRect()
  const p = popup.value
  // Keep the palette anchored to the viewport even when the host scales its content with CSS zoom.
  p.style.zoom = String(1 / (document.body.currentCSSZoom || 1))
  const zoom = p.currentCSSZoom || 1
  p.style.left =
    Math.max(4, Math.min((innerWidth - 4) / zoom, r.right / zoom + 24) - p.offsetWidth) + 'px'
  p.style.top =
    Math.max(8, Math.min((innerHeight - 8) / zoom - p.offsetHeight, r.bottom / zoom + 10)) + 'px'
}


const motion = [
  { opacity: 0, transform: 'translateY(-8px) scale(.95)' },
  { opacity: 1, transform: 'none' },
]
let entrance: Animation | undefined
let closing = false
async function closeMenu() {
  const panel = popup.value
  if (!panel?.open || closing) return
  closing = true
  cancelPreviews()
  panel.classList.add('art-closing')
  if (!reduce.matches) {
    const { opacity, transform } = getComputedStyle(panel)
    entrance?.cancel()
    const exit = animateUI(panel, [{ opacity, transform }, motion[0]], { duration: 145, easing: 'ease-in' })
    await exit?.finished.catch(() => {})
  }
  panel.close()
  panel.classList.remove('art-closing')
  closing = false
}
// Keep each outline in its target's layout box. Only the animation needs coordinates.
function slideMarker(selector: string) {
  const panel = popup.value
  if (!panel?.open || reduce.matches) return
  const previous = panel.querySelector(selector)?.getBoundingClientRect()
  if (!previous) return
  void nextTick(() => {
    const marker = panel.querySelector<HTMLElement>(selector)
    if (!marker || !panel.open || closing || reduce.matches) return
    const target = marker.getBoundingClientRect()
    if (!target.width || !target.height) return
    const x = previous.left - target.left
    const y = previous.top - target.top
    animateUI(marker,
      [
        {
          transform: 'translate(' + x + 'px,' + y + 'px)',
          width: previous.width + 'px',
          height: previous.height + 'px',
        },
        { transform: 'translate(0,0)', width: target.width + 'px', height: target.height + 'px' },
      ],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
    )
  })
}
watch(accent, () => slideMarker('.art-colors .art-marker'))
watch(active, () => slideMarker('.art-gallery .art-marker'))
function onClose() {
  if (popup.value?.open) return
  entrance = undefined
  opened.value = false
}
async function open() {
  if (opened.value || closing) return
  colorStop.value = accent.value
  backgroundStop.value = active.value
  opened.value = true
  await nextTick()
  const panel = popup.value
  if (!panel?.isConnected) return
  panel.showModal()
  position()
  entrance = animateUI(panel, motion, { duration: 230, easing: 'cubic-bezier(.2,.8,.25,1)' })
}
function outside(event: MouseEvent) {
  if (!popup.value || event.target !== popup.value) return
  const r = popup.value.getBoundingClientRect()
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    void closeMenu()
}
chooseArt(active.value, true)
update()
const observer = new MutationObserver(update)
observer.observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'data-background', 'lang', 'data-darkreader-scheme'],
})
system.addEventListener('change', update)
window.addEventListener('focus', update)
document.addEventListener('visibilitychange', update)
window.addEventListener('resize', position)
onBeforeUnmount(() => {
  selection++
  entrance?.cancel()
  popup.value?.close()
  window.removeEventListener('custom-accent', forgetColor)
  window.removeEventListener('focus', update)
  document.removeEventListener('visibilitychange', update)
  observer.disconnect()
  system.removeEventListener('change', update)
  window.removeEventListener('resize', position)
})
</script>
<template>
  <button
    ref="trigger"
    type="button"
    class="art-trigger"
    :title="labels[0]"
    :aria-label="labels[0]"
    aria-haspopup="dialog"
    :aria-expanded="opened"
    @click="open"
  >
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      aria-hidden="true"
    >
      <path
        d="M12 2a10 10 0 1 0 0 20c2 0 2.8-1.4 1.8-3.2-1.2-2.2.3-3.8 2.3-3.8H18c2.7 0 4-1.7 4-4 0-5-5-9-10-9Z"
      />
      <g stroke="none">
        <circle cx="7" cy="10" r="1.6" fill="#22b99e" />
        <circle cx="11" cy="6.8" r="1.6" fill="#629eff" />
        <circle cx="16" cy="8" r="1.6" fill="#ff7595" />
        <circle cx="7.7" cy="15" r="1.6" fill="#f7af38" />
      </g>
    </svg>
  </button>
  <Teleport to="body">
    <dialog
      class="art-popup"
      :class="{ 'art-dim': dim }"
      ref="popup"
      translate="no"
      :aria-label="labels[0]"
      @click="outside"
      @cancel.prevent="closeMenu"
      @close="onClose"
    >
      <div v-if="opened" class="art-content art-options">
        <div class="art-head">
          <div class="art-title">
            <strong>{{ labels[0] }}</strong>
            <small :title="colorName">{{ colorName }}</small>
          </div>
          <button type="button" class="art-reset" @click="resetPalette">
            {{ labels[2] }}
          </button>
          <button type="button" class="art-close" autofocus :aria-label="labels[3]" @click="closeMenu()">×</button>
        </div>
        <div class="art-colors" role="toolbar" :aria-label="labels[0]" @keydown="moveFocus">
          <button
            type="button"
            class="art-system"
            :title="followLabels[0]"
            :aria-label="followLabels[0]"
            :aria-pressed="!custom && accent < 0"
            :tabindex="colorStop === -1 ? 0 : -1"
            @focus="colorStop = -1"
            @click="chooseColor(-1)"
          >
            <i :style="{ '--swatch': systemColor }"
              >AUTO<b v-if="!custom && accent < 0" aria-hidden="true" class="art-marker"></b
            ></i>
          </button>
          <div class="art-swatches">
            <button
              v-for="i in colorOrder"
              :data-color-id="i"
              :key="i"
              type="button"
              :style="{ '--swatch': colors[i][Number(dim)] }"
              :aria-label="colorNames[i]"
              :title="colorNames[i]"
              :aria-pressed="!custom && accent === i"
              :tabindex="colorStop === i ? 0 : -1"
              @focus="colorStop = i"
              @click="chooseColor(i)"
            >
              <i><b v-if="!custom && accent === i" aria-hidden="true" class="art-marker"></b></i>
            </button>
          </div>
        </div>
        <div class="art-head art-background-head">
          <strong>{{ labels[1] }}</strong>
          <button v-if="!oled && !solidBackground" type="button" class="art-current" @click="locateBackground"
            :title="backgroundNames[active]">
            <span>{{ backgroundNames[active] }}</span>
            <small>{{ order.indexOf(active) + 1 }}/{{ artNames.length }}</small>
          </button>
          <label class="art-remember">
            <input type="checkbox" :checked="remember" @change="toggleRemember(($event.target as HTMLInputElement).checked)" />
            {{ rememberLabels[lang.split('-')[0]] || rememberLabels.en }}
          </label>
          <label class="art-follow" :title="followLabels[1]">
            <input type="checkbox" :checked="follow" :aria-label="followLabels[1]"
              @change="toggleFollow(($event.target as HTMLInputElement).checked)" />
            {{ followLabels[2] }}
          </label>
        </div>
        <p v-if="oled">{{ labels[4] }}</p>
        <div v-else class="art-gallery" role="toolbar" :aria-label="labels[1]" @keydown="moveFocus">
          <button
            v-for="i in order"
            :data-art-id="i"
            :aria-busy="loadingId === i"
            :key="i"
            type="button"
            :aria-pressed="active === i && !solidBackground"
            :tabindex="backgroundStop === i ? 0 : -1"
            @focus="backgroundStop = i"
            @click="chooseArt(i)"
          >
            <span class="art-preview">
              <canvas :data-art-id="i" width="320" height="200" aria-hidden="true"></canvas>
              <b v-if="active === i && !solidBackground" aria-hidden="true" class="art-marker"></b>
            </span>
            <span>{{ backgroundNames[i] }}</span>
          </button>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
<style>
#art-menu {
  display: inline-flex;
  align-items: center;
  flex: none;
}
body #art-menu .art-trigger {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid color-mix(in srgb, currentColor 13%, transparent);
  padding: 0;
  border-radius: 50%;
  background: color-mix(in srgb, currentColor 5%, transparent);
  color: var(--art-accent, currentColor);
  cursor: pointer;
}
body #art-menu .art-trigger:hover {
  background: color-mix(in srgb, currentColor 13%, transparent);
}
dialog.art-popup {
  --ring: var(--art-accent, currentColor);
  --line-art: color-mix(in srgb, currentColor 15%, transparent);
  font: 14px/1.4 var(--hh-font, var(--font, system-ui));
  position: fixed;
  inset: auto;
  margin: 0;
  box-sizing: border-box;
  width: min(456px, 100vw - 16px);
  max-width: none;
  max-height: min(480px, 68vh);
  max-height: min(480px, 68dvh);
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  padding: 0;
  background: #f9fbff;
  color: #182738;
  box-shadow: inset 0 1px 0 #ffffff70, 0 18px 52px #08152536, 0 3px 10px #08152514;
  overflow: clip;
}
.art-popup .art-content {
  max-height: calc(min(480px, 68vh) - 2px);
  max-height: calc(min(480px, 68dvh) - 2px);
  overscroll-behavior: contain;
  touch-action: pan-y pinch-zoom;
  overflow: hidden auto;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, currentColor 30%, transparent) transparent;
  scroll-padding-block: 10px;
}
.art-options {
  padding: 16px 18px 20px;
  box-sizing: border-box;
}
dialog.art-popup.art-dim {
  background: #111a27;
  color: #edf3fc;
}
@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  dialog.art-popup {
    -webkit-backdrop-filter: blur(22px) saturate(145%);
    backdrop-filter: blur(22px) saturate(145%);
    background: linear-gradient(135deg, #ffffff57, transparent 46%), rgb(247 250 255 / 76%);
  }
  dialog.art-popup.art-dim {
    background: linear-gradient(135deg, #ffffff10, transparent 45%), rgb(12 21 35 / 79%);
    box-shadow: inset 0 1px 0 #ffffff2e, 0 18px 52px #0006;
  }
}
@media (prefers-reduced-transparency: reduce) {
  dialog.art-popup { background: #f9fbff; -webkit-backdrop-filter: none; backdrop-filter: none; }
  dialog.art-popup.art-dim { background: #111a27; }
}
html:is([data-mode='oled'], [data-theme='oled']) dialog.art-popup {
  background: #000;
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  box-shadow: none;
}
.art-popup::backdrop {
  background: #0814291a;
}
.art-popup button {
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
}
.art-popup button:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 1px;
}
.art-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 30px;
}
.art-head small {
  opacity: 0.7;
}
.art-title {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}
.art-title strong { flex: none; }
.art-title small {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
}
.art-head .art-reset {
  margin-left: auto;
  flex: none;
  min-height: 30px;
  font-size: 12px;
  color: var(--ring);
}
.art-head .art-close {
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--line-art);
  min-height: 0;
  width: 30px;
  height: 30px;
  flex: none;
  font-size: 20px;
  line-height: 1;
}
.art-colors {
  display: grid;
  grid-template-columns: clamp(44px, 12vw, 54px) minmax(0, 1fr);
  align-items: center;
  margin: 0 0 6px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line-art);
}
.art-swatches {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
}
.art-popup .art-system,
.art-swatches button {
  min-height: 0;
  height: 38px;
  display: grid;
  place-items: center;
  min-width: 0;
  border-radius: 999px;
}
.art-system i {
  display: grid;
  place-items: center;
  width: calc(100% - 9px);
  height: clamp(20px, 5vw, 23px);
  border-radius: 999px;
  font: 700 clamp(10px, 2.6vw, 12px)/1 var(--hh-font, var(--font, system-ui));
  color: white;
}
.art-dim .art-system i {
  color: #081429;
}
.art-popup .art-background-head {
  gap: 2px 10px;
  flex-wrap: wrap;
}
.art-background-head small {
  font-variant-numeric: tabular-nums;
}
.art-popup .art-current {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1 0 108px;
  min-height: 32px;
  font-size: 12px;
  color: var(--ring);
}
.art-current span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.art-current:is(:hover, :focus-visible) span {
  text-decoration: underline;
}
.art-popup .art-background-head .art-remember { margin-left: auto; }
.art-popup :is(.art-follow, .art-remember) {
  display: flex;
  gap: 6px;
  align-items: center;
  min-height: 32px;
  margin-left: 0;
  font-size: 12px;
  cursor: pointer;
}
.art-popup .art-background-head input[type='checkbox'] {
  appearance: auto;
  flex: none;
  width: 15px;
  height: 15px;
  padding: 0;
  margin: 0;
  accent-color: var(--ring);
  cursor: pointer;
}
.art-popup .art-background-head input:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
@media (max-width: 340px) {
  dialog.art-popup {
    width: calc(100vw - 8px);
  }
}
.art-gallery {
  isolation: isolate;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px 6px;
  margin-top: 8px;
}
.art-gallery button {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  font-size: 12px;
  border-radius: 10px;
  word-break: normal;
  overflow-wrap: anywhere;
}
.art-gallery canvas {
  display: block;
  width: 100%;
  aspect-ratio: 8 / 5;
  height: auto;
  border-radius: 10px;
  box-sizing: border-box;
  border: 1px solid var(--line-art);
}

.art-gallery canvas:not([data-variant]) {
  background: linear-gradient(135deg, var(--line-art), transparent);
}
.art-gallery canvas[data-error] { border-style: dashed; }
.art-gallery button[aria-busy=true] .art-preview::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(110deg, transparent 25%, #ffffff69 50%, transparent 75%) 0 0 / 200% 100%;
}
@media (prefers-reduced-motion: no-preference) {
  .art-gallery button[aria-busy=true] .art-preview::after { animation: art-loading 1s linear infinite; }
  @keyframes art-loading { to { background-position: -200% 0; } }
}
.art-gallery button[aria-pressed='true'] span {
  color: var(--ring);
  font-weight: bold;
}
.art-gallery button:hover canvas {
  filter: brightness(1.07);
}
@media (max-width: 420px) {
  .art-options {
    padding: 12px;
  }
  .art-gallery {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 340px) {
  .art-options {
    padding-inline: 8px;
  }
}
@media (max-width: 480px), (any-pointer: coarse) {
  .art-popup .art-current { flex-basis: calc(100% - 46px); }
  .art-popup .art-background-head .art-remember { margin-left: 0; }
  .art-swatches { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .art-head .art-close { width: 40px; height: 40px; }
  .art-head .art-reset, .art-popup .art-system, .art-swatches button,
  .art-popup .art-current, .art-popup :is(.art-follow, .art-remember) { min-height: 40px; }
}
.art-popup {
  transform-origin: top right;
}
.art-preview {
  position: relative;
  width: 100%;
  border-radius: 10px;
}
.art-colors i {
  position: relative;
  background: var(--swatch);
}
.art-swatches i {
  display: block;
  width: clamp(16px, 5vw, 23px);
  aspect-ratio: 1;
  border-radius: 50%;
  flex: none;
}
.art-popup .art-marker {
  position: absolute;
  inset: 0;
  pointer-events: none;
  outline: 2px solid var(--ring);
  outline-offset: 2px;
  border-radius: inherit;
  z-index: 1;
}
.art-gallery .art-marker {
  outline-offset: 1px;
}
@media (prefers-reduced-motion: no-preference) and (forced-colors:none) {
  .art-popup[open]::backdrop {
    transition: opacity 145ms ease;
  }
  @starting-style {
    .art-popup[open]::backdrop {
      opacity: 0;
    }
  }
  .art-popup.art-closing::backdrop {
    opacity: 0;
  }
  #art-menu .art-trigger,
  .art-popup button {
    transition:
      background-color var(--hh-control-duration,150ms) var(--hh-control-ease,ease),
      color var(--hh-control-duration,150ms) var(--hh-control-ease,ease);
  }
  #art-menu .art-trigger svg,
  .art-colors i,
  .art-gallery .art-preview,
  .art-gallery canvas {
    transition:
      transform 180ms ease,
      filter 180ms ease;
  }
  #art-menu .art-trigger[aria-expanded='true'] svg {
    transform: rotate(-15deg);
  }
  .art-colors button:is(:hover, :focus-visible) i {
    filter: brightness(1.08);
  }
  .art-gallery button:focus-visible canvas { filter:brightness(1.07) }
  .art-colors button:active i {transform:scale(.92)}
  .art-gallery button:active .art-preview {
    transform: scale(0.96);
  }
}
@media (forced-colors: active) {
  dialog.art-popup {
    background: Canvas !important;
    color: CanvasText !important;
    border-color: CanvasText;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  .art-colors i {
    forced-color-adjust: none;
  }
  .art-popup .art-marker {
    outline-color: Highlight;
  }
}
</style>
