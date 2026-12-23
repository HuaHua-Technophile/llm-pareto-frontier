<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElCheckbox } from 'element-plus/es/components/checkbox/index'
import { ElScrollbar } from 'element-plus/es/components/scrollbar/index'
import 'element-plus/es/components/checkbox/style/css'
import 'element-plus/es/components/scrollbar/style/css'
import { artNames, drawArtwork, artColors as colors } from './artwork'

const props = defineProps<{ customColorKey?: string }>()
const root = document.documentElement
const words = {
  zh: [
    '主题色',
    '背景',
    '恢复默认',
    '关闭',
    'OLED 模式使用纯黑背景',
    '蓝莓 湖蓝 松绿 青碧 琥珀 珊瑚 玫红 葡萄 靛紫 石墨',
  ],
  en: [
    'Theme color',
    'Background',
    'Reset',
    'Close',
    'OLED uses a pure black background',
    'Blue Cyan Pine Teal Amber Coral Rose Grape Indigo Graphite',
  ],
  ja: [
    'テーマカラー',
    '背景',
    '初期設定',
    '閉じる',
    'OLED では黒い背景を使用します',
    '青 水色 松 緑 琥珀 珊瑚 薔薇 葡萄 藍 黒鉛',
  ],
  es: [
    'Color del tema',
    'Fondo',
    'Restablecer',
    'Cerrar',
    'OLED usa un fondo negro puro',
    'Azul Cian Pino Turquesa Ámbar Coral Rosa Uva Índigo Grafito',
  ],
  pt: [
    'Cor do tema',
    'Fundo',
    'Restaurar',
    'Fechar',
    'OLED usa fundo preto puro',
    'Azul Ciano Pinho Turquesa Âmbar Coral Rosa Uva Índigo Grafite',
  ],
  fr: [
    'Couleur du thème',
    'Fond',
    'Réinitialiser',
    'Fermer',
    'Le fond OLED est noir pur',
    'Bleu Cyan Sapin Turquoise Ambre Corail Rose Raisin Indigo Graphite',
  ],
  ru: [
    'Цвет темы',
    'Фон',
    'Сбросить',
    'Закрыть',
    'OLED использует чёрный фон',
    'Синий Голубой Хвойный Бирюзовый Янтарь Коралл Роза Виноград Индиго Графит',
  ],
}
const storage = (k: string, max: number, fallback: number) => {
  try {
    const v = localStorage.getItem(k)
    if (v !== null && Number.isInteger(+v) && +v >= 0 && +v < max) return +v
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
const active = ref(storage('journal-art', artNames.length, 0))
const accent = ref(storage('art-accent', colors.length, -1))
const lang = ref(root.lang)
const otherNames: Record<string, string[]> = {
  ja: '潮の絹|磁器の花|霧の山|星環|オーロラ|夕日の湾|星の軌跡|花の草原|砂丘|青磁|雨の窓|流氷|睡蓮|ネオン港|竹林|月と雲海|雪峰と松林|深海のクラゲ|青海波|熱気球'.split(
    '|',
  ),
  es: 'Seda marina|Porcelana|Niebla|Órbitas|Aurora|Ocaso|Estelas|Pradera|Dunas|Celadón|Lluvia|Témpanos|Nenúfares|Neón|Bambú|Mar de nubes|Pinos alpinos|Medusas|Seigaiha|Globos'.split(
    '|',
  ),
  pt: 'Seda das marés|Porcelana|Neblina|Órbitas|Aurora|Pôr do sol|Rastros|Prado|Dunas|Celadon|Chuva|Gelo|Nenúfares|Néon|Bambu|Mar de nuvens|Pinhal alpino|Medusas|Seigaiha|Balões'.split(
    '|',
  ),
  fr: 'Soie marine|Porcelaine|Brume|Orbites|Aurore|Crépuscule|Étoiles|Prairie|Dunes|Céladon|Pluie|Banquise|Nénuphars|Néons|Bambou|Mer de nuages|Pins alpins|Méduses|Seigaiha|Montgolfières'.split(
    '|',
  ),
  ru: 'Шёлк|Фарфор|Туман|Орбиты|Сияние|Закат|Звёзды|Луг|Дюны|Селадон|Дождь|Льдины|Кувшинки|Неон|Бамбук|Облака|Горные сосны|Медузы|Сэйгайха|Аэростаты'.split(
    '|',
  ),
}
const labels = computed(() => words[lang.value.split('-')[0] as keyof typeof words] || words.en)
const system = matchMedia('(prefers-color-scheme: dark)')
const dim = ref(false)
const oled = ref(false)
const opened = ref(false)
const popup = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()

const follow = ref(Boolean(storage('art-follow', 2, 1)))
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
  const channels = rgb.slice(1).map(Number)
  // Keep link text legible on the light and dark panels.
  const level = channels[0] * 0.299 + channels[1] * 0.587 + channels[2] * 0.114
  const mix = dim.value
    ? Math.max(0, (166 - level) / (255 - level || 1))
    : Math.max(0, 1 - 105 / (level || 1))
  return (
    '#' +
    channels
      .map((v) =>
        Math.round(v * (1 - mix) + (dim.value ? 255 : 0) * mix)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
function update() {
  lang.value = root.lang
  const scheme = getComputedStyle(root)
    .colorScheme.replace(/\bonly\b/g, '')
    .trim()
  dim.value = scheme === 'dark' || (scheme !== 'light' && system.matches)
  oled.value = (root.dataset.mode || root.dataset.theme) === 'oled'
  systemColor.value = readAccent()
  const color =
    custom.value || (accent.value < 0 ? systemColor.value : colors[accent.value][Number(dim.value)])
  root.style.setProperty('--art-accent', color)
  tint.value = follow.value ? custom.value || (accent.value < 0 ? color : String(accent.value)) : '-1'
  if (root.dataset.artColor !== tint.value) root.dataset.artColor = tint.value
  window.dispatchEvent(new Event('palette-updated'))
  if (opened.value) void nextTick(previews)
}
function toggleFollow(value: boolean) {
  follow.value = value
  save('art-follow', Number(value))
  update()
}
function resetPalette() {
  follow.value = true
  save('art-follow', 1)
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
function chooseArt(i: number) {
  active.value = i
  root.dataset.artwork = String(i)
  save('journal-art', i)
  window.dispatchEvent(new Event('art-background'))
}
function forgetColor(event: Event) {
  custom.value = (event as CustomEvent<string>).detail || ''
  accent.value = -1
  save('art-accent', -1)
  update()
}
window.addEventListener('custom-accent', forgetColor)
function previews() {
  if (oled.value) return
  const variant = String(dim.value) + ':' + tint.value
  popup.value?.querySelectorAll<HTMLCanvasElement>('.art-gallery canvas').forEach((c, i) => {
    if (c.dataset.variant === variant) return
    drawArtwork(c, i, dim.value, tint.value)
    c.dataset.variant = variant
  })
}
// The trigger moves while the header settles. Re-anchor only on open and viewport resize.
function position() {
  if (!opened.value || !popup.value || !trigger.value) return
  const r = trigger.value.getBoundingClientRect()
  const p = popup.value
  // Match liquidGL's viewport-sized canvas even when the host scales its content with CSS zoom.
  p.style.zoom = String(1 / (document.body.currentCSSZoom || 1))
  const zoom = p.currentCSSZoom || 1
  p.style.left =
    Math.max(4, Math.min((innerWidth - 4) / zoom, r.right / zoom + 24) - p.offsetWidth) + 'px'
  p.style.top =
    Math.max(8, Math.min((innerHeight - 8) / zoom - p.offsetHeight, r.bottom / zoom + 10)) + 'px'
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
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
  panel.classList.add('art-closing')
  if (!reduce.matches) {
    const { opacity, transform } = getComputedStyle(panel)
    entrance?.cancel()
    await panel
      .animate([{ opacity, transform }, motion[0]], { duration: 145, easing: 'ease-in' })
      .finished.catch(() => {})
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
    if (!marker || !panel.open) return
    const target = marker.getBoundingClientRect()
    if (!target.width || !target.height) return
    const x = previous.left - target.left
    const y = previous.top - target.top
    marker.animate(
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
// A modal lives in the browser's top layer. Its own lens samples the same
// decorative canvas as the page; the scrolling controls never enter the snapshot.
type PaletteLens = {
  destroy(): void
  renderer?: { captureSnapshot(): Promise<unknown>; _backendReady?: Promise<boolean> }
}
const lowTransparency = matchMedia('(prefers-reduced-transparency: reduce)')
const forced = matchMedia('(forced-colors: active)')
let lens: PaletteLens | undefined
function releaseGlass() {
  const old = lens
  lens = undefined
  if (popup.value) delete popup.value.dataset.glass
  old?.destroy()
}
function syncGlass() {
  const panel = popup.value
  if (
    !panel?.open ||
    closing ||
    oled.value ||
    reduce.matches ||
    lowTransparency.matches ||
    forced.matches
  ) {
    releaseGlass()
    return
  }
  const liquid = (window as Window & { liquidGL?: (options: object) => PaletteLens }).liquidGL
  if (!liquid || root.dataset.optics !== 'liquid') return
  if (lens) {
    void lens.renderer?.captureSnapshot()
    return
  }
  const sky = document.querySelector<HTMLCanvasElement>('.hh-sky canvas')
  if (!sky) return
  try {
    const instance = liquid({
      target: 'dialog.art-popup[open] > .art-pane',
      snapshot: '.hh-sky',
      resolution: Math.min(2, sky.width / Math.max(1, sky.clientWidth)),
      zIndex: 1,
      refraction: 0.008,
      aberration: 0,
      bevelDepth: 0.08,
      bevelWidth: 0.15,
      frost: 4,
      shadow: false,
      specular: !oled.value,
      magnify: 1.15,
      tilt: false,
      interaction: 'none',
      reveal: 'none',
      tint: dim.value ? 'rgba(0,0,0,0.32)' : 'rgba(255,255,255,0.32)',
      on: {
        init(ready: PaletteLens) {
          if (ready === lens && panel.open) panel.dataset.glass = 'liquid'
        },
      },
    })
    lens = instance
    const layer = panel.querySelector(':scope > canvas')
    if (!layer || !instance?.renderer) {
      releaseGlass()
      return
    }
    const failed = () => {
      if (lens === instance) releaseGlass()
    }
    layer.setAttribute('aria-hidden', 'true')
    layer.addEventListener('webglcontextlost', failed, { once: true })
    void instance.renderer._backendReady?.then((ready) => {
      if (!ready) failed()
    }, failed)
  } catch {
    releaseGlass()
  }
}
const optics = new MutationObserver(() => {
  if (!popup.value?.open) return
  if (root.dataset.optics === 'liquid') syncGlass()
  else releaseGlass()
})
optics.observe(root, { attributes: true, attributeFilter: ['data-optics'] })
const media = [reduce, lowTransparency, forced]
for (const query of media) query.addEventListener('change', syncGlass)
watch([dim, oled], () => {
  releaseGlass()
  void nextTick(syncGlass)
})
function onClose() {
  if (popup.value?.open) return
  releaseGlass()
  opened.value = false
}
async function open() {
  opened.value = true
  await nextTick()
  const panel = popup.value!
  panel.showModal()
  update()
  position()
  previews()
  syncGlass()
  if (!reduce.matches)
    entrance = panel.animate(motion, { duration: 230, easing: 'cubic-bezier(.2,.8,.25,1)' })
}
function scrollHeader({ scrollTop }: { scrollTop: number }) {
  popup.value?.querySelector('.art-options')?.classList.toggle('art-scrolled', scrollTop > 0)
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
root.dataset.artwork = String(active.value)
update()
const observer = new MutationObserver(update)
observer.observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'lang', 'data-darkreader-scheme'],
})
system.addEventListener('change', update)
window.addEventListener('focus', update)
document.addEventListener('visibilitychange', update)
window.addEventListener('resize', position)
onBeforeUnmount(() => {
  window.removeEventListener('custom-accent', forgetColor)
  window.removeEventListener('focus', update)
  document.removeEventListener('visibilitychange', update)
  optics.disconnect()
  for (const query of media) query.removeEventListener('change', syncGlass)
  releaseGlass()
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
      <div class="art-pane" aria-hidden="true"></div>
      <ElScrollbar
        v-if="opened"
        class="art-scroll"
        wrap-class="art-content"
        view-class="art-options"
        max-height="calc(100dvh - 18px)"
        @scroll="scrollHeader"
      >
        <div class="art-head">
          <strong>{{ labels[0] }}</strong>
          <button type="button" class="art-reset" @click="resetPalette">
            {{ labels[2] }}
          </button>
          <button type="button" class="art-close" :aria-label="labels[3]" @click="closeMenu()">×</button>
        </div>
        <div class="art-colors">
          <button
            type="button"
            class="art-system"
            :title="followLabels[0]"
            :aria-label="followLabels[0]"
            :aria-pressed="!custom && accent < 0"
            @click="chooseColor(-1)"
          >
            <i :style="{ '--swatch': systemColor }"
              >AUTO<b v-if="!custom && accent < 0" aria-hidden="true" class="art-marker"></b
            ></i>
          </button>
          <div class="art-swatches">
            <button
              v-for="(pair, i) in colors"
              :key="i"
              type="button"
              :style="{ '--swatch': pair[Number(dim)] }"
              :aria-label="labels[5].split(' ')[i]"
              :title="labels[5].split(' ')[i]"
              :aria-pressed="!custom && accent === i"
              @click="chooseColor(i)"
            >
              <i><b v-if="!custom && accent === i" aria-hidden="true" class="art-marker"></b></i>
            </button>
          </div>
        </div>
        <div class="art-head art-background-head">
          <strong>{{ labels[1] }}</strong>
          <small v-if="!oled">{{ active + 1 }}/{{ artNames.length }}</small>
          <ElCheckbox
            class="art-follow"
            :title="followLabels[1]"
            :model-value="follow"
            :aria-label="followLabels[1]"
            @change="toggleFollow(Boolean($event))"
          >
            {{ followLabels[2] }}
          </ElCheckbox>
        </div>
        <p v-if="oled">{{ labels[4] }}</p>
        <div v-else class="art-gallery">
          <button
            v-for="(names, i) in artNames"
            :key="i"
            type="button"
            :aria-pressed="active === i"
            @click="chooseArt(i)"
          >
            <span class="art-preview">
              <canvas width="200" height="200" aria-hidden="true"></canvas>
              <b v-if="active === i" aria-hidden="true" class="art-marker"></b>
            </span>
            <span>{{
              otherNames[lang.split('-')[0]]?.[i] ?? names[lang.startsWith('zh') ? 0 : 1]
            }}</span>
          </button>
        </div>
      </ElScrollbar>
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
  max-height: calc(100dvh - 16px);
  border-radius: 22px;
  border: 1px solid var(--line-art);
  padding: 0;
  background: var(--popup-fill, #f9fbff);
  color: #182738;
  box-shadow: 0 14px 60px #08152542;
  overflow: clip;
}
.art-pane {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.art-popup > canvas {
  visibility: hidden;
  max-width: none;
  max-height: none;
}
.art-popup[data-glass='liquid'] > canvas {
  visibility: visible;
}
.art-popup[data-glass='liquid']:not(.art-dim) > canvas {
  filter: invert(1) brightness(0.68) invert(1);
}
.art-popup .art-scroll {
  position: relative;
  z-index: 2;
  height: auto;
  --el-scrollbar-bg-color: currentColor;
  --el-scrollbar-hover-bg-color: var(--ring);
}
.art-popup .art-content {
  overscroll-behavior: contain;
  overflow-x: hidden;
}
.art-options {
  padding: 16px 18px 20px;
  box-sizing: border-box;
}
dialog.art-popup.art-dim {
  background: var(--popup-fill, #111a27);
  color: #edf3fc;
}
.art-popup::backdrop {
  background: #08142922;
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
.art-head .art-reset {
  margin-left: auto;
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
  grid-template-columns: repeat(10, minmax(0, 1fr));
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
  gap: 6px;
  flex-wrap: wrap;
}
.art-background-head small {
  font-variant-numeric: tabular-nums;
}
.art-popup .art-follow {
  display: flex;
  gap: 6px;
  align-items: center;
  min-height: 32px;
  margin-left: auto;
  font-size: 12px;
  cursor: pointer;
}
.art-popup .art-follow.el-checkbox {
  --el-checkbox-text-color: inherit;
  --el-checkbox-checked-text-color: inherit;
  --el-checkbox-bg-color: transparent;
  --el-checkbox-input-border: 1px solid var(--line-art);
  --el-checkbox-checked-bg-color: var(--ring);
  --el-checkbox-checked-input-border-color: var(--ring);
  --el-checkbox-checked-icon-color: light-dark(white, #081429);
  --el-checkbox-input-border-color-hover: var(--ring);
  color: inherit;
  margin-right: 0;
}
.art-popup .art-follow .el-checkbox__label {
  color: inherit;
  padding: 0;
  font: inherit;
}
.art-popup .art-follow .el-checkbox__inner {
  border-radius: 4px;
  border-color: color-mix(in srgb, currentColor 55%, transparent);
}
.art-follow:focus-within .el-checkbox__inner {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
@media (max-width: 340px) {
  dialog.art-popup {
    width: calc(100vw - 8px);
  }
}
.art-gallery {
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
  aspect-ratio: 1;
  height: auto;
  border-radius: 10px;
  box-sizing: border-box;
  border: 1px solid var(--line-art);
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
.art-popup .art-head:first-child {
  position: sticky;
  top: -16px;
  z-index: 1;
  padding-block: 8px;
  margin-top: -8px;
}
.art-options.art-scrolled > .art-head:first-child {
  background: var(--sticky-fill, #f9fbff);
}
.art-dim .art-options.art-scrolled > .art-head:first-child {
  background: var(--sticky-fill, #111a27);
}
@media (max-width: 340px) {
  .art-options {
    padding-inline: 8px;
  }
}
@media (max-width: 420px) {
  .art-popup .art-head:first-child {
    top: -12px;
  }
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
@media (prefers-reduced-motion: no-preference) {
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
      background-color 160ms ease,
      color 160ms ease;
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
  .art-gallery button:active .art-preview {
    transform: scale(0.96);
  }
}
@media (forced-colors: active) {
  .art-colors i {
    forced-color-adjust: none;
  }
  .art-popup .art-marker {
    outline-color: Highlight;
  }
}
</style>
