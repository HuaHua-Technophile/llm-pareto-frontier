<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { artNames, drawArtwork, artColors as colors } from './artwork'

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
function update() {
  if (root.dataset.artColor !== String(accent.value)) root.dataset.artColor = String(accent.value)
  lang.value = root.lang
  const scheme = getComputedStyle(document.documentElement)
    .colorScheme.replace(/\bonly\b/g, '')
    .trim()
  dim.value = scheme === 'dark' || (scheme !== 'light' && system.matches)
  oled.value = (root.dataset.mode || root.dataset.theme) === 'oled'
  if (accent.value >= 0) root.style.setProperty('--art-accent', colors[accent.value][Number(dim.value)])
  else root.style.removeProperty('--art-accent')
  window.dispatchEvent(new Event('palette-updated'))
  if (opened.value) void nextTick(previews)
}
function resetPalette() {
  chooseColor(-1)
  chooseArt(0)
}
function chooseColor(i: number) {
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
function forgetColor() {
  accent.value = -1
  save('art-accent', -1)
  update()
}
window.addEventListener('custom-accent', forgetColor)
function previews() {
  if (oled.value) return
  const variant = String(dim.value) + ':' + accent.value
  popup.value?.querySelectorAll('canvas').forEach((c, i) => {
    if (c.dataset.variant === variant) return
    drawArtwork(c, i, dim.value, accent.value)
    c.dataset.variant = variant
  })
}
function position() {
  if (!opened.value || !popup.value || !trigger.value) return
  const r = trigger.value.getBoundingClientRect()
  const p = popup.value
  p.style.left =
    Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.right - p.offsetWidth + 24)) + 'px'
  p.style.top = Math.max(8, Math.min(innerHeight - p.offsetHeight - 8, r.bottom + 10)) + 'px'
}
async function open() {
  opened.value = true
  await nextTick()
  popup.value?.showModal()
  if (popup.value) popup.value.scrollTop = 0
  position()
  previews()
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
    popup.value.close()
}
root.dataset.artwork = String(active.value)
update()
const observer = new MutationObserver(update)
observer.observe(root, {
  attributes: true,
  attributeFilter: ['data-mode', 'data-theme', 'lang', 'data-darkreader-scheme'],
})
system.addEventListener('change', update)
window.addEventListener('resize', position)
onBeforeUnmount(() => {
  window.removeEventListener('custom-accent', forgetColor)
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
      ref="popup"
      translate="no"
      :aria-label="labels[0]"
      @click="outside"
      @close="opened = false"
    >
      <template v-if="opened">
        <div class="art-head">
          <strong>{{ labels[0] }}</strong>
          <button type="button" class="art-reset" @click="resetPalette">
            {{ labels[2] }}
          </button>
          <button type="button" class="art-close" :aria-label="labels[3]" @click="popup?.close()">
            ×
          </button>
        </div>
        <div class="art-swatches">
          <button
            v-for="(pair, i) in colors"
            :key="i"
            type="button"
            :style="{ '--swatch': pair[Number(dim)] }"
            :aria-label="labels[5].split(' ')[i]"
            :title="labels[5].split(' ')[i]"
            :aria-pressed="accent === i"
            @click="chooseColor(i)"
          ></button>
        </div>
        <div class="art-head">
          <strong>{{ labels[1] }}</strong><small v-if="!oled"
            >{{ active + 1 }} / {{ artNames.length }}</small
          >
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
            <canvas width="200" height="126" aria-hidden="true"></canvas>
            <span>{{
              otherNames[lang.split('-')[0]]?.[i] ?? names[lang.startsWith('zh') ? 0 : 1]
            }}</span>
          </button>
        </div>
      </template>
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
  --ring: var(--art-accent, light-dark(#146197, #9ddcff));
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
  padding: 16px 18px 20px;
  background: light-dark(#f9fbff, #111a27);
  color: light-dark(#182738, #edf3fc);
  box-shadow: 0 14px 60px #08152542;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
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
  font-size: 12px;
  color: var(--ring);
}
.art-head .art-close {
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--line-art);
  width: 30px;
  height: 30px;
  font-size: 20px;
  line-height: 1;
}
.art-swatches {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 1px;
  margin: 10px 0 14px;
  border-bottom: 1px solid var(--line-art);
  padding-bottom: 14px;
}
.art-swatches button {
  height: 34px;
  display: grid;
  place-items: center;
}
.art-swatches button::before {
  content: '';
  width: clamp(16px, 5vw, 23px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--swatch);
}
.art-swatches button[aria-pressed='true']::before {
  outline: 2px solid var(--swatch);
  outline-offset: 3px;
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
  aspect-ratio: 1.65;
  height: auto;
  border-radius: 10px;
  box-sizing: border-box;
  border: 1px solid var(--line-art);
}
.art-gallery button[aria-pressed='true'] canvas {
  outline: 2px solid var(--ring);
  outline-offset: 1px;
}
.art-gallery button[aria-pressed='true'] span {
  color: var(--ring);
  font-weight: bold;
}
.art-gallery button:hover canvas {
  filter: brightness(1.07);
}
@media (max-width: 420px) {
  dialog.art-popup {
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
  background: inherit;
}
@media (max-width: 420px) {
  .art-popup .art-head:first-child {
    top: -12px;
  }
}
</style>
