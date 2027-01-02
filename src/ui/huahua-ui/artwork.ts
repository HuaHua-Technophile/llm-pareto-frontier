// The gallery and full-size scenes share deterministic drawing routines.
const palettes = [
  // Tidal silk
  [
    ['#f4fbfb', '#cee9ee', '#95cddd', '#b8b3e0', '#ffe7c4', '#ffffff'],
    ['#0d1627', '#182b3e', '#246b7d', '#4f4d7a', '#a17e77', '#a9d5e6'],
  ],
  // Porcelain petals
  [
    ['#fff7f2', '#f8ded3', '#f1b4a6', '#caaac8', '#fff2b9', '#ffffff'],
    ['#1e1628', '#3b2133', '#844b4f', '#653e65', '#af7b59', '#e6c7b9'],
  ],
  // Mist in the hills
  [
    ['#f9fbf2', '#d7e7df', '#92c0b4', '#7fa3b5', '#ffd7a6', '#ffffff'],
    ['#071b24', '#16363b', '#31675f', '#20415c', '#a7835d', '#aad4cb'],
  ],
  // Orbital light
  [
    ['#f6f5ff', '#dfdef8', '#a1bcf0', '#c5a5da', '#ffe1b3', '#ffffff'],
    ['#0e1129', '#222544', '#375b8c', '#684274', '#957570', '#c1cde6'],
  ],
]

export const artNames: readonly (readonly [string, string])[] = [
  ['潮汐丝绸', 'Tidal Silk'],
  ['瓷光花瓣', 'Porcelain Petals'],
  ['雾山', 'Misty Hills'],
  ['星环', 'Orbital Light'],
  ['极光峡湾', 'Aurora Fjord'],
  ['落日海湾', 'Sunset Bay'],
  ['星轨', 'Star Trails'],
  ['风中花野', 'Wildflower Meadow'],
  ['流金沙丘', 'Golden Dunes'],
  ['青瓷冰裂', 'Celadon Glaze'],
  ['玻璃雨幕', 'Rain on Glass'],
  ['浮冰群岛', 'Ice Floes'],
  ['睡莲水光', 'Water Lilies'],
  ['霓虹海港', 'Neon Harbor'],
  ['竹林', 'Bamboo Grove'],
  ['月下云海', 'Moonlit Clouds'],
  ['雪峰松林', 'Alpine Pines'],
  ['深海水母', 'Jellyfish'],
  ['青海波纹', 'Seigaiha'],
  ['热气球', 'Balloons'],
  ['叠纸山谷', 'Paper Valley'],
  ['锦鲤清池', 'Koi Pond'],
  ['日蚀光冠', 'Solar Eclipse'],
  ['玫瑰彩窗', 'Rose Window'],
  ['海角灯塔', 'Lighthouse'],
  ['天灯夜市', 'Sky Lanterns'],
  ['琉璃泡影', 'Glass Bubbles'],
  ['折扇交叠', 'Folding Fans'],
  ['白沙碧浪', 'White Sands'],
  ['蒲公英', 'Dandelions'],
  ['山川等高线', 'Contour Lines'],
  ['水晶棱镜', 'Crystal Prism'],
  ['流星天文台', 'Observatory'],
  ['霞光古塔', 'Pagoda at Dusk'],
  ['土星之环', 'Saturn'],
  ['紫藤花雨', 'Wisteria'],
  ['鎏金街景', 'Deco Skyline'],
  ['鹦鹉螺', 'Nautilus'],
  ['萤火森林', 'Firefly Woods'],
  ['雪夜小镇', 'Snow Village'],
  ['水墨江山', 'Ink River'],
  ['青绿山水', 'Jade Mountains'],
  ['金箔丹霞', 'Gilded Cliffs'],
  ['月下松林', 'Moonlit Pines'],
  ['极光雪原', 'Polar Snow'],
  ['云海日出', 'Cloud Sunrise'],
  ['深海微光', 'Ocean Glow'],
  ['暮色森林', 'Forest Twilight'],
  ['长虹玻璃', 'Fluted Glass'],
  ['棱镜折射', 'Refraction'],
  ['光谱分散', 'Prism Spectrum'],
  ['丝绸流场', 'Silk Flow'],
  ['液态金属', 'Liquid Metal'],
  ['弥散极光', 'Aurora Veil'],
  ['珠光陶瓷', 'Nacre'],
  ['星云尘埃', 'Stardust'],
  ['银河旋臂', 'Spiral Galaxy'],
  ['黑洞吸积盘', 'Accretion Disk'],
  ['星际云海', 'Celestial Sea'],
  ['虹彩浮珠', 'Opal Bubble'],
  ['镜面水银', 'Quicksilver'],
  ['珊瑚棱片', 'Coral Prism'],
  ['柔光散景', 'Soft Bokeh'],
  ['蜜糖切面', 'Honey Facets'],
]

export const artCount = artNames.length

// Persist the original zero-based IDs, even when the gallery is compacted.
const storedIds = [52, 53, 54, 55, 56, 57, 58, 59, 61, 63, 65, 69, 72]
const unchanged = 51
export function savedArtwork(index: number) {
  return index < unchanged ? index : storedIds[index - unchanged]
}
export function restoredArtwork(value: number) {
  if (!Number.isInteger(value) || value < 0) return -1
  if (value < unchanged) return value
  const slot = storedIds.indexOf(value)
  return slot < 0 ? -1 : unchanged + slot
}

export function shuffledArtwork() {
  const order = artNames.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

// Keep one order per document, including when a host remounts its toolbar.
let pageOrder: number[] | undefined
export function artworkOrder(initial: number) {
  if (!pageOrder) pageOrder = [initial, ...shuffledArtwork().filter(id => id !== initial)]
  return pageOrder
}

export function randomArtwork(previous: number) {
  const exclude = Number.isInteger(previous) && previous >= 0 && previous < artCount
  const pick = Math.floor(Math.random() * (artCount - Number(exclude)))
  return exclude && pick >= previous ? pick + 1 : pick
}

// Array indices are saved preferences. Display in 30° OKLCH steps starting at blue.
export const colorOrder = [0, 8, 7, 6, 5, 4, 10, 11, 2, 3, 1, 9] as const
// Light controls, dark controls and the secondary pigment for tinted artwork.
export const artColors = [
  ['#1456bf', '#90baff', '#6480ea'],
  ['#006e73', '#06e7f0', '#039aad'],
  ['#1d6c00', '#98e787', '#22a350'],
  ['#005944', '#0dd1a4', '#029f8c'],
  ['#893e01', '#f68d4d', '#c86f01'],
  ['#b42538', '#ffa3a3', '#d95b4a'],
  ['#920b60', '#f080b8', '#d45885'],
  ['#88319b', '#e99dfa', '#be60b7'],
  ['#5332a7', '#a492fb', '#996edb'],
  ['#2f434d', '#a4bfcd', '#738da0'],
  ['#805a00', '#ffc763', '#a78401'],
  ['#525201', '#c0c13c', '#7e9500'],
] as const

// Each day/night swatch already includes its lightness adjustment. Derive
// themed pigments before drawing, retaining luminance and transparency.
function sceneColors(theme: number | string) {
  const palette =
    typeof theme === 'string' && /^#[a-f0-9]{6}$/i.test(theme)
      ? [theme, theme, theme]
      : artColors[Number(theme)]
  if (!palette) return (hex: string) => hex
  const cache = new Map<string, string>()
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const luminance = (v: number[]) => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]
  const primary = rgb(palette[0])
  const secondary = rgb(palette[2])
  return (hex: string) => {
    const saved = cache.get(hex)
    if (saved) return saved
    const base = rgb(hex)
    const light = luminance(base)
    const hue = primary.map((v, i) => v + ((secondary[i] - v) * light) / 255)
    const level = luminance(hue)
    // Compress chroma near the ends of the range instead of clipping channels.
    const scale = Math.min(
      1,
      light / Math.max(1, level - Math.min(...hue)),
      (255 - light) / Math.max(1, Math.max(...hue) - level),
    )
    const channels = base.map((v, i) => {
      const themed = light + (hue[i] - level) * scale
      return Math.round(v * 0.31 + themed * 0.69)
        .toString(16)
        .padStart(2, '0')
    })
    const pigment = '#' + channels.join('') + hex.slice(7)
    cache.set(hex, pigment)
    return pigment
  }
}

// Original illustrations and CC0 sources are listed in scenes/sources.json.
const landscapes: {
  day: [string, string]
  night?: [string, string]
  x: number
  y: number
  wash?: [number, number]
}[] = [
  { day: [new URL('./scenes/east1.svg', import.meta.url).href, new URL('./scenes/east1.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.02, 0.48] },
  { day: [new URL('./scenes/east2.svg', import.meta.url).href, new URL('./scenes/east2.webp', import.meta.url).href], x: 0.49, y: 0.5, wash: [0.01, 0.36] },
  { day: [new URL('./scenes/east3.svg', import.meta.url).href, new URL('./scenes/east3.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.01, 0.29] },
  { day: [new URL('./scenes/east4.svg', import.meta.url).href, new URL('./scenes/east4.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.15, 0.13] },
  { day: [new URL('./scenes/wild1.svg', import.meta.url).href, new URL('./scenes/wild1.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.01, 0.31] },
  { day: [new URL('./scenes/wild2.svg', import.meta.url).href, new URL('./scenes/wild2.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.02, 0.46] },
  { day: [new URL('./scenes/wild3.svg', import.meta.url).href, new URL('./scenes/wild3.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.07, 0.18] },
  { day: [new URL('./scenes/wild4.svg', import.meta.url).href, new URL('./scenes/wild4.webp', import.meta.url).href], x: 0.5, y: 0.5, wash: [0.05, 0.19] },
  { day: [new URL('./scenes/optic1.svg', import.meta.url).href, new URL('./scenes/optic1.webp', import.meta.url).href], night: [new URL('./scenes/optic1-night.svg', import.meta.url).href, new URL('./scenes/optic1-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic2.svg', import.meta.url).href, new URL('./scenes/optic2.webp', import.meta.url).href], night: [new URL('./scenes/optic2-night.svg', import.meta.url).href, new URL('./scenes/optic2-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic3.svg', import.meta.url).href, new URL('./scenes/optic3.webp', import.meta.url).href], night: [new URL('./scenes/optic3-night.svg', import.meta.url).href, new URL('./scenes/optic3-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic5.svg', import.meta.url).href, new URL('./scenes/optic5.webp', import.meta.url).href], night: [new URL('./scenes/optic5-night.svg', import.meta.url).href, new URL('./scenes/optic5-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic6.svg', import.meta.url).href, new URL('./scenes/optic6.webp', import.meta.url).href], night: [new URL('./scenes/optic6-night.svg', import.meta.url).href, new URL('./scenes/optic6-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic7.svg', import.meta.url).href, new URL('./scenes/optic7.webp', import.meta.url).href], night: [new URL('./scenes/optic7-night.svg', import.meta.url).href, new URL('./scenes/optic7-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/optic8.svg', import.meta.url).href, new URL('./scenes/optic8.webp', import.meta.url).href], night: [new URL('./scenes/optic8-night.svg', import.meta.url).href, new URL('./scenes/optic8-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/space1.svg', import.meta.url).href, new URL('./scenes/space1.webp', import.meta.url).href], night: [new URL('./scenes/space1-night.svg', import.meta.url).href, new URL('./scenes/space1-night.webp', import.meta.url).href], x: 0.53, y: 0.5 },
  { day: [new URL('./scenes/space2.svg', import.meta.url).href, new URL('./scenes/space2.webp', import.meta.url).href], night: [new URL('./scenes/space2-night.svg', import.meta.url).href, new URL('./scenes/space2-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/space3.svg', import.meta.url).href, new URL('./scenes/space3.webp', import.meta.url).href], night: [new URL('./scenes/space3-night.svg', import.meta.url).href, new URL('./scenes/space3-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/space4.svg', import.meta.url).href, new URL('./scenes/space4.webp', import.meta.url).href], night: [new URL('./scenes/space4-night.svg', import.meta.url).href, new URL('./scenes/space4-night.webp', import.meta.url).href], x: 0.49, y: 0.5 },
  { day: [new URL('./scenes/43831.svg', import.meta.url).href, new URL('./scenes/43831.webp', import.meta.url).href], night: [new URL('./scenes/43831-night.svg', import.meta.url).href, new URL('./scenes/43831-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/218882.svg', import.meta.url).href, new URL('./scenes/218882.webp', import.meta.url).href], night: [new URL('./scenes/218882-night.svg', import.meta.url).href, new URL('./scenes/218882-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/coral-prism.svg', import.meta.url).href, new URL('./scenes/coral-prism.webp', import.meta.url).href], night: [new URL('./scenes/coral-prism-night.svg', import.meta.url).href, new URL('./scenes/coral-prism-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/179920.svg', import.meta.url).href, new URL('./scenes/179920.webp', import.meta.url).href], night: [new URL('./scenes/179920-night.svg', import.meta.url).href, new URL('./scenes/179920-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
  { day: [new URL('./scenes/318138.svg', import.meta.url).href, new URL('./scenes/318138.webp', import.meta.url).href], night: [new URL('./scenes/318138-night.svg', import.meta.url).href, new URL('./scenes/318138-night.webp', import.meta.url).href], x: 0.5, y: 0.5 },
]
const firstLandscape = artCount - landscapes.length
function sceneUrl(id: number, preview: boolean, dark: boolean) {
  const scene = landscapes[id - firstLandscape]
  if (!scene) return
  return (dark && scene.night || scene.day)[preview ? 1 : 0]
}
const loaded = new Map<string, HTMLImageElement>()
const loading = new Map<string, Promise<void>>()

export function prepareArtwork(id: number, preview = false, dark = false): Promise<void> | undefined {
  const url = sceneUrl(id, preview, dark)
  if (!url) return
  if (loaded.has(url)) return
  const existing = loading.get(url)
  if (existing) return existing
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  const pending = image.decode().then(() => { loaded.set(url, image) }).finally(() => loading.delete(url))
  loading.set(url, pending)
  return pending
}

function paintLandscape(ctx: CanvasRenderingContext2D, id: number, dark: boolean,
  tint: number | string, visibleWidth: number, visibleHeight: number, preview = false) {
  const { x: focusX, y: focusY, wash } = landscapes[id - firstLandscape]
  // Retain the previous palette until the new one decodes.
  const image = loaded.get(sceneUrl(id, preview, dark)!) ?? loaded.get(sceneUrl(id, preview, !dark)!)
  if (!image) return
  const scale = Math.max(visibleWidth / image.naturalWidth, visibleHeight / image.naturalHeight)
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale
  const x = (ctx.canvas.width - visibleWidth) / 2 + (visibleWidth - width) * focusX
  const y = (visibleHeight - height) * focusY
  ctx.save()
  ctx.resetTransform()
  ctx.fillStyle = dark ? '#101b30' : '#dbe8f8'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.drawImage(image, x, y, width, height)
  if (String(tint) !== '-1') {
    ctx.globalCompositeOperation = 'color'
    ctx.globalAlpha = 0.78
    ctx.fillStyle = sceneColors(tint)('#888888')
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.globalCompositeOperation = 'source-over'
  }
  if (wash) {
    ctx.globalAlpha = wash[Number(dark)]
    ctx.fillStyle = dark ? '#071326' : '#fffaf3'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  ctx.restore()
  if (wash) finishPaper(ctx, dark)
}

// A fixed, seamless grain breaks up colour banding without reading back the scene.
let grain: HTMLCanvasElement | undefined
function finishPaper(ctx: CanvasRenderingContext2D, dark: boolean) {
  const { width, height } = ctx.canvas
  // Grade thumbnails and the full surface identically, without tinting UI controls.
  ctx.save()
  ctx.resetTransform()
  ctx.globalAlpha = dark ? 0.22 : 0.1
  ctx.fillStyle = dark ? '#000' : '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
  if (width < 400) return
  if (!grain) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 192
    const brush = tile.getContext('2d')
    if (!brush) return
    const pixels = brush.createImageData(tile.width, tile.height)
    let seed = 7429
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const value = seed >>> 24
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
      pixels.data[i + 3] = 255
    }
    brush.putImageData(pixels, 0, 0)
    grain = tile
  }
  const pattern = ctx.createPattern(grain, 'repeat')
  if (!pattern) return
  ctx.save()
  ctx.resetTransform()
  ctx.globalAlpha = 0.033
  ctx.fillStyle = pattern
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}

export function drawArtwork(
  canvas: HTMLCanvasElement,
  index: number,
  dark: boolean,
  theme: number | string = -1,
  preview = false,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !canvas.width || !canvas.height) return
  const style = ((Math.trunc(index) % artCount) + artCount) % artCount
  if (style >= firstLandscape) {
    return paintLandscape(ctx, style, dark, theme, canvas.width, canvas.height, preview)
  }
  const pigment = sceneColors(theme)
  const w = 1000
  const h = (w * canvas.height) / canvas.width
  const tau = Math.PI * 2
  ctx.save()
  ctx.globalAlpha = 1
  ctx.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0)
  if (style >= palettes.length) {
    paintScene(ctx, style, dark, w, h, pigment, preview)
    ctx.restore()
    finishPaper(ctx, dark)
    return
  }
  const [paper, sky, ink, shadow, gold, light] = palettes[style][dark ? 1 : 0].map(pigment)
  const base = ctx.createLinearGradient(0, 0, w * 0.3, h)
  ;[paper, sky, paper, sky, paper].forEach((c, i) => base.addColorStop(i / 4, c))
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  function glow(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string,
    opacity: number,
  ) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.globalAlpha = opacity
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const bands = Math.max(3, Math.round(h / 570))
  const step = h / bands
  for (let i = 0; i < bands; i++) {
    glow(ctx, i % 2 ? 150 : 850, (i + 0.35) * step, 550, ink, 0.47)
    glow(ctx, i % 2 ? 810 : 190, (i + 0.7) * step, 470, gold, dark ? 0.19 : 0.42)
  }

  // Keep the fine detail anchored to the same points in previews and full scenes.
  let state = 71803 + style
  const sample = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const gilt = pigment(dark ? '#ffdcac' : '#c27a48')
  const deep = pigment(dark ? '#060c24' : '#466388')
  if (style === 0) {
    // Twisting ribbons with a pinched waist and fine engraved contours.
    for (let i = -1; i <= bands; i++) {
      ctx.save()
      ctx.translate(i % 2 ? w : 0, (i + 0.42 + 0.13 * Math.sin(i * 2)) * step)
      ctx.scale(i % 2 ? -1 : 1, step / (400 + 85 * Math.cos(i * 2)))
      const lift = 190 * Math.sin(i * 2.4 + 0.45)
      const fall = 145 * Math.cos(i * 2.4)
      const ribbon = ctx.createLinearGradient(0, 130, w, -180)
      ribbon.addColorStop(0, shadow)
      ribbon.addColorStop(0.36, ink)
      ribbon.addColorStop(0.51, sky)
      ribbon.addColorStop(0.63, light)
      ribbon.addColorStop(0.71, gold)
      ribbon.addColorStop(0.87, ink)
      ribbon.addColorStop(1, shadow)
      ctx.beginPath()
      ctx.moveTo(-50, 100)
      ctx.bezierCurveTo(340, -440 + lift, 610, 370 + fall, 1050, -230)
      ctx.lineTo(1050, 55)
      ctx.bezierCurveTo(580, 450 + fall, 370, -530 + lift, -50, 380)
      ctx.closePath()
      ctx.globalAlpha = dark ? 0.37 : 0.58
      ctx.fillStyle = ribbon
      ctx.fill()
      if (!preview) {
        ctx.save()
        ctx.clip()
        const silk = ctx.createLinearGradient(100, -100, 830, 120)
        for (const [at, color] of [[0, deep], [0.18, light], [0.27, sky], [0.51, shadow],
          [0.57, deep], [0.67, gold], [0.7, light], [0.82, ink], [1, deep]] as const)
          silk.addColorStop(at, color)
        ctx.globalAlpha = dark ? 0.27 : 0.44
        ctx.fillStyle = silk
        ctx.fill()
        ctx.restore()
      }
      // The woven picks follow both Bézier edges, even through a twist.
      if (ctx.canvas.width >= 400) {
        ctx.save()
        ctx.clip()
        ctx.beginPath()
        for (let k = 1; k < 312; k++) {
          const u = k / 312, v = 1 - u
          const x = -50 * v ** 3 + 3 * 340 * v * v * u + 3 * 610 * v * u * u + 1050 * u ** 3
          const y = 100 * v ** 3 + 3 * (-440 + lift) * v * v * u + 3 * (370 + fall) * v * u * u - 230 * u ** 3
          ctx.moveTo(x, y)
          ctx.lineTo(x + 90 * u * v * (v - u), y + 280 * v ** 3 - 270 * v * v * u + 240 * v * u * u + 285 * u ** 3)
        }
        ctx.strokeStyle = deep
        ctx.lineWidth = 0.65
        ctx.globalAlpha = 0.18
        ctx.stroke()
        ctx.restore()
      }
      for (let j = 0; j <= 60; j++) {
        const t = j / 60 + 0.023 * Math.sin(j * 0.42) * Math.sin(j * Math.PI / 60)
        ctx.beginPath()
        ctx.moveTo(-50, 100 + 280 * t)
        ctx.bezierCurveTo(
          340 + 30 * t,
          -440 + lift - 90 * t,
          610 - 30 * t,
          370 + fall + 80 * t,
          1050,
          -230 + 285 * t,
        )
        ctx.strokeStyle = j % 15 === 0 ? gilt : j % 5 ? light : deep
        ctx.globalAlpha = j % 15 ? 0.11 + sample() * 0.29 : 0.68
        ctx.lineWidth = j % 15 ? 0.6 + sample() : 2
        ctx.stroke()
        if (j % 15 === 0) {
          ctx.setLineDash([0.6, 7, 1.4, 16, 3.2, 13])
          ctx.lineCap = 'round'
          ctx.lineWidth = 3.3
          ctx.globalAlpha = 0.82
          ctx.strokeStyle = light
          ctx.stroke()
          ctx.setLineDash([])
          ctx.lineCap = 'butt'
        }
      }
      // Silk threads catch the light on the upper fold.
      const u = 0.62, v = 1 - u
      const x = -50 * v ** 3 + 3 * 340 * v * v * u + 3 * 610 * v * u * u + 1050 * u ** 3
      const y = 100 * v ** 3 + 3 * (-440 + lift) * v * v * u + 3 * (370 + fall) * v * u * u - 230 * u ** 3
      glow(ctx, x, y, 88, light, dark ? 0.2 : 0.42)
      ctx.restore()
    }
  } else if (style === 1) {
    // Offset, translucent fans. Petals catch light along one folded edge.
    for (let i = 0; i < bands; i++) {
      ctx.save()
      ctx.translate(i % 2 ? 846 : 85, (i + 0.53) * step)
      ctx.scale(i % 2 ? -1 : 1, step / 457)
      for (let j = 0; j < 7; j++) {
        ctx.save()
        ctx.rotate((j - 3) * 0.32 + 0.22 * Math.sin(i * 2))
        const reach = 515 + 170 * Math.cos(j * 1.3 + i)
        const petal = ctx.createLinearGradient(0, -155, 60, 112)
        petal.addColorStop(0, light)
        petal.addColorStop(0.31, j % 2 ? ink : shadow)
        petal.addColorStop(0.78, j % 3 ? sky : gold)
        petal.addColorStop(1, paper)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(reach * 0.26, -90, reach * 0.77, -264, reach, -61)
        ctx.bezierCurveTo(reach * 0.88, 166, reach * 0.43, 134, 0, 0)
        ctx.globalAlpha = dark ? 0.58 : 0.72
        ctx.fillStyle = petal
        ctx.fill()
        ctx.strokeStyle = light
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.clip()
        // The thin curled lip catches the light without crossing the cut edge.
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(reach * 0.26, -90, reach * 0.77, -264, reach, -61)
        ctx.bezierCurveTo(reach * 0.78, -240, reach * 0.26, -63, 0, 0)
        ctx.fillStyle = light
        ctx.globalAlpha = 0.48
        ctx.fill()
        const vein = ctx.createLinearGradient(0, 0, reach, 0)
        vein.addColorStop(0, gilt)
        vein.addColorStop(0.48, light + '38')
        vein.addColorStop(0.91, light)
        vein.addColorStop(1, gold)
        if (!preview) {
          // Lateral veins sprout from the curved midrib and fade into the lip.
          ctx.beginPath()
          for (let k = 1; k < 17; k++) {
            const t = k / 20, x = reach * t, y = -61 * t ** 3
            ctx.moveTo(x, y)
            ctx.quadraticCurveTo(x + 33, y - 5, x + 86, y - 105 * Math.sin(t * Math.PI))
            ctx.moveTo(x, y)
            ctx.quadraticCurveTo(x + 39, y, x + 75, y + 54 * Math.sin(t * Math.PI))
          }
          ctx.strokeStyle = gilt
          ctx.globalAlpha = 0.31
          ctx.lineWidth = 0.85
          ctx.stroke()
        }
        ctx.strokeStyle = vein
        ctx.globalAlpha = dark ? 0.63 : 0.85
        ctx.beginPath()
        for (let n = -11; n <= 11; n++) {
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(reach * 0.3, n * 6, reach * 0.62, n * 17, reach, -61)
        }
        ctx.lineWidth = 0.95
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(reach * 0.32, -12, reach * 0.69, 52, reach, -61)
        ctx.quadraticCurveTo(reach * 0.74, 104, 0, 0)
        ctx.fillStyle = vein
        ctx.globalAlpha = 0.52
        ctx.fill()
        if (ctx.canvas.width >= 400 && (i + j) % 3 === 0) {
          // A bead on the petal reflects the upper rim and shades its lower edge.
          for (const [x, y, r] of [[reach * 0.61, -34, 16], [reach * 0.66, -19, 6]]) {
            const bead = ctx.createRadialGradient(x - 0.35 * r, y - 0.38 * r, 0, x, y, r)
            bead.addColorStop(0, light)
            bead.addColorStop(0.4, light + '22')
            bead.addColorStop(0.82, shadow + '66')
            bead.addColorStop(1, gold)
            ctx.beginPath()
            ctx.arc(x, y, r, 0, tau)
            ctx.fillStyle = bead
            ctx.globalAlpha = 0.88
            ctx.fill()
            ctx.beginPath()
            ctx.arc(x, y, r * 0.76, 0.26, 1.74)
            ctx.strokeStyle = light
            ctx.lineWidth = r * 0.13
            ctx.stroke()
          }
        }
        ctx.restore()
      }
      glow(ctx, 0, 0, 177, gold, 0.56)
      glow(ctx, 0, 0, 62, light, 0.7)
      for (let n = 0; n < 44; n++) {
        const a = (sample() - 0.5) * 3.8
        const r = 36 + sample() * 117
        const x = r * Math.cos(a),
          y = r * Math.sin(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(x * 0.6, y * 0.35, x, y)
        ctx.strokeStyle = gilt
        ctx.globalAlpha = 0.48
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(x, y, 6, 3, a, 0, tau)
        ctx.fillStyle = n % 2 ? light : gilt
        ctx.globalAlpha = 0.82
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x - 1, y - 1, 1.7, 0, tau)
        ctx.fillStyle = light
        ctx.fill()
      }
      ctx.restore()
    }
  } else if (style === 2) {
    const sunX = 276,
      sunY = step * 0.48,
      radius = Math.min(88, step * 0.19)
    glow(ctx, sunX, sunY, radius * 3.8, gold, 0.67)
    ctx.beginPath()
    ctx.arc(sunX, sunY, radius, 0, tau)
    const disc = ctx.createLinearGradient(0, sunY - radius, 0, sunY + radius)
    disc.addColorStop(0, light)
    disc.addColorStop(1, gilt)
    ctx.fillStyle = disc
    ctx.globalAlpha = 0.91
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let k = 0; k < 6; k++) {
      const y = sunY + radius * (0.21 + 0.12 * k)
      ctx.fillStyle = light
      ctx.globalAlpha = 0.19 + 0.04 * k
      ctx.fillRect(sunX - radius, y, radius * 2, 0.9 + k * 0.51)
    }
    ctx.restore()
    for (let k = 0; k < 11; k++) {
      const x = 460 + k * 26,
        y = sunY - 70 + Math.abs(k - 6) * 11 + sample() * 33
      const wing = 6 + sample() * 11
      ctx.beginPath()
      ctx.moveTo(x - wing, y - wing * 0.42)
      ctx.quadraticCurveTo(x - wing * 0.26, y - wing * 0.56, x, y)
      ctx.quadraticCurveTo(x + wing * 0.34, y - wing * 0.75, x + wing, y - wing * 0.6)
      ctx.quadraticCurveTo(x + 0.22 * wing, y - 0.44 * wing, x, y + 0.19 * wing)
      ctx.quadraticCurveTo(x - wing * 0.33, y - 0.35 * wing, x - wing, y - wing * 0.42)
      ctx.fillStyle = dark ? light : deep
      ctx.globalAlpha = dark ? 0.84 : 0.72
      ctx.fill()
    }
    for (let i = 0; i < bands; i++) {
      const y = step * (i + 0.59)
      for (let j = 0; j < 4; j++) {
        const mid = y + step * (0.07 + 0.212 * j)
        const fog = ctx.createLinearGradient(0, mid - step * 0.21, 0, mid + step * 0.61)
        fog.addColorStop(0, j % 2 ? deep : shadow)
        fog.addColorStop(0.25, j % 2 ? shadow : ink)
        fog.addColorStop(0.72, sky)
        fog.addColorStop(1, paper)
        const trees = new Path2D()
        ctx.beginPath()
        for (let x = 0; x <= w; x += 2) {
          const p = x * 0.006 + i * 2.1 + j * 1.76
          const ridge =
            Math.sin(p) +
            0.39 * Math.sin(p * 2.8) +
            0.13 * Math.cos(p * 8.6) +
            0.044 * Math.sin(p * 23) +
            0.014 * Math.cos(p * 61)
          const top = mid + step * (0.14 + 0.041 * j) * ridge
          ctx.lineTo(x, top)
          if (j >= 1 && sample() < 0.36 + ridge * 0.14) {
            const s = (3 + 2 * j) * (0.53 + sample() * 2.4)
            trees.moveTo(x, top - s)
            trees.lineTo(x + s * 0.1, top - s * 0.57)
            trees.lineTo(x + s * 0.05, top - s * 0.61)
            trees.lineTo(x + s * 0.16, top - s * 0.28)
            trees.lineTo(x + s * 0.09, top - s * 0.34)
            trees.lineTo(x + s * 0.21, top + 2)
            trees.lineTo(x - s * 0.21, top + 2)
            trees.lineTo(x - s * 0.09, top - s * 0.34)
            trees.lineTo(x - s * 0.16, top - s * 0.28)
            trees.lineTo(x - s * 0.05, top - s * 0.61)
            trees.lineTo(x - s * 0.1, top - s * 0.57)
            trees.closePath()
          }
        }
        ctx.lineTo(w, h)
        ctx.lineTo(0, h)
        ctx.closePath()
        ctx.globalAlpha = 0.56 + j * 0.12
        ctx.fillStyle = fog
        ctx.fill()
        if (!preview && j > 0) {
          ctx.save()
          ctx.clip()
          // Broken ink washes drift in from the valleys beneath the tree line.
          ctx.scale(1, 0.085)
          for (let k = 0; k < 5; k++) {
            const x = 100 + 210 * k + 95 * Math.sin(k * 8 + i + j)
            const y = mid + step * (0.16 + 0.11 * Math.cos(2 * k + j))
            glow(ctx, x, y / 0.085, 120 + 24 * k, k % 3 ? light : deep, dark ? 0.18 : 0.34)
          }
          ctx.restore()
        }
        ctx.fill(trees)
        ctx.save()
        ctx.translate(sample() * w, mid + 0.13 * step)
        ctx.scale(1, 0.11)
        glow(ctx, 0, 0, 400, light, dark ? 0.19 : 0.53)
        ctx.restore()
      }
    }
  } else {
    // Scatter stars behind the tilted ring system.
    for (let i = 0; i < 520; i++) {
      const x = sample() * w,
        y = sample() * h,
        r = 0.6 + sample() * 1.7
      ctx.globalAlpha = sample() * 0.7 + 0.21
      ctx.fillStyle = i % 6 ? light : gilt
      ctx.beginPath()
      ctx.arc(x, y, r, 0, tau)
      ctx.fill()
      if (i % 22 === 0) {
        ctx.fillRect(x - 6, y - 0.5, 12, 1)
        ctx.fillRect(x - 0.5, y - 9, 1, 18)
        glow(ctx, x, y, 23, light, 0.48)
      }
    }
    for (let i = 0; i < bands - 1; i++) {
      ctx.save()
      const row = h / (bands - 1)
      const radius = Math.min(i % 2 ? 85 : 143, row * 0.45)
      ctx.translate(i % 2 ? 773 : 237, (i + 0.51) * row)
      ctx.rotate(i % 2 ? 0.39 : -0.27)
      const tilt = Math.min(0.46, step / 1050)
      glow(ctx, 0, 0, radius * 1.8, gold, 0.54)
      if (!preview) {
        const x = (i % 2 ? -1 : 1) * radius * 1.67, y = -radius * 0.86
        const moon = ctx.createRadialGradient(x - radius * 0.07, y - radius * 0.09, 0, x, y, radius * 0.17)
        moon.addColorStop(0, light)
        moon.addColorStop(0.36, gold)
        moon.addColorStop(0.82, shadow)
        moon.addColorStop(1, deep)
        glow(ctx, x, y, radius * 0.41, gold, 0.44)
        ctx.beginPath()
        ctx.arc(x, y, radius * 0.17, 0, tau)
        ctx.globalAlpha = 0.95
        ctx.fillStyle = moon
        ctx.fill()
      }
      // Use the same concentric ellipses on both sides of the planet.
      const rings = (front: boolean) => {
        const start = front ? 0 : Math.PI, end = front ? Math.PI : tau
        const sheen = ctx.createLinearGradient(-3 * radius, 0, 3 * radius, 0)
        sheen.addColorStop(0, shadow)
        sheen.addColorStop(0.28, ink)
        sheen.addColorStop(0.5, light)
        sheen.addColorStop(0.76, gold)
        sheen.addColorStop(1, ink)
        for (let j = 0; j < 4; j++) {
          const r = radius * (1.48 + j * 0.53)
          for (const offset of [0, -0.18, -0.14, -0.06, 0.06, 0.13, 0.18]) {
            const a = r + radius * offset
            ctx.beginPath()
            ctx.ellipse(0, 0, a, a * tilt, 0, start, end)
            ctx.lineWidth = offset ? 1.25 : radius * 0.36 * tilt
            ctx.strokeStyle = offset === 0.13 ? gilt : offset ? light : sheen
            ctx.globalAlpha = offset === 0.13 ? 0.82 : offset ? 0.54 : 0.45
            ctx.stroke()
          }
        }
      }
      rings(false)
      const globe = ctx.createRadialGradient(-radius * 0.42, -radius * 0.76, 0, 0, 0, radius)
      globe.addColorStop(0, light)
      globe.addColorStop(0.26, gold)
      globe.addColorStop(0.58, shadow)
      globe.addColorStop(0.94, deep)
      globe.addColorStop(1, ink)
      ctx.fillStyle = globe
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, tau)
      ctx.fill()
      ctx.strokeStyle = light
      ctx.stroke()
      ctx.save()
      ctx.clip()
      for (let k = 0; k < 40; k++) {
        ctx.beginPath()
        ctx.ellipse(0, radius * (sample() * 2 - 1.33), radius * 1.24, radius * 0.32, 0, 0, Math.PI)
        ctx.globalAlpha = sample() * 0.18
        ctx.lineWidth = sample() * 7
        ctx.strokeStyle = k % 2 ? gold : ink
        ctx.stroke()
      }
      // The foreground rings cast a penumbra on the curved surface below.
      ctx.beginPath()
      ctx.ellipse(0, radius * 0.15, radius * 2.28, radius * 2.28 * tilt, 0, 0, Math.PI)
      ctx.strokeStyle = deep
      ctx.globalAlpha = 0.38
      ctx.lineWidth = radius * tilt * 1.5
      ctx.stroke()
      const rim = ctx.createLinearGradient(-radius * 0.66, -radius * 0.74, 0, 0)
      rim.addColorStop(0, light)
      rim.addColorStop(0.48, light + '00')
      ctx.beginPath()
      ctx.arc(0, 0, radius * 0.98, 0, tau)
      ctx.strokeStyle = rim
      ctx.globalAlpha = 0.52
      ctx.lineWidth = radius * 0.025
      ctx.stroke()
      ctx.restore()
      rings(true)
      ctx.restore()
    }
  }
  ctx.restore()
  finishPaper(ctx, dark)
}

// Work in equal units on both axes. The horizon fits within the first screen;
// more portrait space reveals detail further downstream, without stretching it.
function paintScene(
  c: CanvasRenderingContext2D,
  style: number,
  dark: boolean,
  w: number,
  h: number,
  pigment: (hex: string) => string,
  preview: boolean,
) {
  const { cos, sin, PI, min, max } = Math
  const tau = PI * 2
  const unit = min(1, h / 630)
  const area = min(6, max(0.6, h / w))
  const horizon = min(h * 0.46, max(210, h * 0.23))
  let seed = style * 71993
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const between = (lo: number, hi: number) => lo + (hi - lo) * rand()
  const tone = (day: string, night: string) => pigment(dark ? night : day)
  type Color = string | CanvasGradient
  function gradient(y: number, end: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, end)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function wash(...colors: string[]) {
    c.fillStyle = gradient(0, h, ...colors)
    c.globalAlpha = 1
    c.fillRect(0, 0, w, h)
  }
  function mist(x: number, y: number, r: number, color: string, alpha: number) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    c.globalAlpha = alpha
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function fill(color: Color, alpha: number) {
    c.globalAlpha = alpha
    c.fillStyle = color
    c.fill()
  }
  function stroke(color: Color, alpha: number, width: number) {
    c.globalAlpha = alpha
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: Color,
    alpha: number,
    angle = 0,
  ) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, tau)
    fill(color, alpha)
  }
  function line(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: Color,
    alpha: number,
    width: number,
  ) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + dx, y + dy)
    stroke(color, alpha, width)
  }
  function stars(limit: number) {
    for (let i = 0; i < 220 * area; i++) {
      const x = rand() * w,
        y = rand() * limit,
        r = between(0.5, 2.1)
      ellipse(x, y, r, r, tone('#fffbe9', '#e6e2cf'), between(0.24, 0.88))
      if (i % 17 === 0) {
        line(x - r * 3, y, r * 6, 0, tone('#fffdee', '#e6e4d4'), 0.66, 1)
        line(x, y - r * 5, 0, r * 10, tone('#fffdee', '#e6e4d4'), 0.64, 0.8)
      }
    }
  }
  function moon(x: number, y: number, r: number, color: string) {
    mist(x, y, r * 3.8, color, 0.48)
    ellipse(x, y, r, r, gradient(y - r, y + r, tone('#fffbe0', '#e6e2c7'), color), dark ? 0.77 : 0.99)
  }
  function water(y: number, sun: number, color: string, reflection: string) {
    c.fillStyle = gradient(y, h, color + '66', color + '08')
    c.globalAlpha = 1
    c.fillRect(0, y, w, h - y)
    for (let i = 0; i < area * 340; i++) {
      const t = rand(),
        width = between(2, 15) + t * 38
      const x = i % 3 ? rand() * w : sun + (rand() + rand() - 1) * (80 + 310 * t)
      line(
        x - width / 2,
        y + t * (h - y),
        width,
        0,
        i % 3 ? tone('#fffffb', '#e6e6e2') : reflection,
        between(0.07, 0.47),
        between(0.6, 2.8),
      )
    }
  }
  // Each scene uses the same seeded geometry for thumbnails, full size and tint changes.
  if (style >= 20) {
    const cream = tone('#fffbea', '#f6dcae')
    const ink = tone('#354775', '#080f26')
    const teal = tone('#248d97', '#16586b')
    const coral = tone('#fb7458', '#e45555')
    const gold = tone('#fbb754', '#ec9a52')
    const sky = tone('#9cd9fa', '#101d45')
    const lilac = tone('#b097e4', '#594589')
    const white = tone('#ffffff', '#cde8ff')
    const pine = tone('#287665', '#103641')
    const depth = min(h * 0.54, 445)
    const center = min(h * 0.47, 365)
    function shape(color: Color, alpha: number, ...points: number[]) {
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
      c.closePath()
      fill(color, alpha)
    }
    function ridge(y: number, amp: number, color: Color, phase: number) {
      c.beginPath()
      for (let x = -10; x <= w + 10; x += 5)
        c.lineTo(x, y + amp * (sin(x / 148 + phase) + 0.32 * cos(x / 61 - phase)))
      c.lineTo(w, h)
      c.lineTo(0, h)
      fill(color, 1)
    }
    function ring(x: number, y: number, r: number, color: Color, alpha: number, width = 1) {
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      stroke(color, alpha, width)
    }
    function birds(x: number, y: number) {
      for (let i = 0; i < 8; i++) {
        const a = x + i * 37,
          b = y + sin(i * 0.73) * 35 + between(-18, 18),
          r = between(7, 19)
        c.beginPath()
        c.moveTo(a - r, b - 6)
        c.quadraticCurveTo(a - 4, b - 6, a, b)
        c.quadraticCurveTo(a + 4, b - 9, a + r, b - 10)
        stroke(ink, 0.68, 2)
      }
    }
    switch (style) {
      case 20: {
        // Edge-lit cut paper with terraced fir groves.
        const apricot = tone('#ffc296', '#70436c')
        const plum = tone('#84365c', '#251938')
        wash(apricot, tone('#fff4c8', '#cd7881'), plum)
        const sx = 326,
          sy = depth * 0.39
        mist(sx, sy, 335, cream, 0.76)
        for (let j = 0; j < 16; j++)
          ring(sx, sy, 94 + 9 * j + j * j * 0.4, cream, 0.45 - j * 0.019, j % 4 === 0 ? 2 : 0.8)
        moon(sx, sy, 81, gold)
        if (!preview) {
          // Fine gold-leaf rays emerge between the concentric embossings.
          c.beginPath()
          for (let j = 0; j < 120; j++) {
            const a = j * tau / 120, end = j % 5 ? 118 : 178
            c.moveTo(sx + 85 * cos(a), sy + 85 * sin(a))
            c.lineTo(sx + end * cos(a), sy + end * sin(a))
          }
          stroke(cream, 0.54, 1.1)
        }
        for (let j = 0; j < 13; j++) {
          const x = between(-60, 920),
            y = between(18, depth * 0.61),
            r = between(12, 34)
          c.beginPath()
          c.moveTo(x - 2 * r, y)
          c.bezierCurveTo(x - r, y, x - r, y - r * 0.58, x, y - 0.42 * r)
          c.bezierCurveTo(x + r * 0.6, y - r * 1.5, x + 1.8 * r, y - r * 0.55, x + 2 * r, y - r * 0.23)
          c.lineTo(x + 4 * r, y)
          fill(cream, 0.34)
          line(x - r, y + 4, 3 * r, 0, cream, 0.6, 1.5)
        }
        birds(590, depth * 0.36)
        const layers = [
          tone('#f6b496', '#b06271'),
          tone('#e78067', '#874166'),
          tone('#cd5258', '#632d59'),
          plum,
          ink,
        ]
        const count = Math.ceil(h / 161) + 3
        const top = depth * 0.61
        for (let i = 0; i < count; i++) {
          const y = top + (i * (h - top)) / (count - 0.4)
          const left = i % 2 === 0
          const summit = (x: number) =>
            y +
            82 * (left ? x / w : 1 - x / w) +
            43 * sin(x / 159 + i * 1.75) +
            13 * cos(x / 63 - i) +
            6 * cos(x / 24 + i * 3)
          const layer = layers[i < 4 ? i : 3 + (i % 2)]
          const points: number[] = []
          for (let x = -8; x <= w + 8; x += 8) points.push(x, summit(x))
          // The translated rim must close below the canvas, even on a descending ridge.
          points.push(w + 8, h + 128, -8, h + 128)
          c.save()
          c.translate(0, -15)
          shape(ink, 0.06, ...points)
          c.translate(0, 7)
          shape(ink, 0.12, ...points)
          c.translate(0, 5)
          shape(gradient(y - 43, y + 127, cream, apricot), 0.89, ...points)
          c.restore()
          shape(
            gradient(y - 25, y + 132, layer, i < 3 ? layers[i + 1] : tone('#473359', '#121226')),
            1,
            ...points,
          )
          for (let j = 1; j < 5; j++) {
            c.beginPath()
            for (let x = -8; x <= w + 8; x += 10) c.lineTo(x, summit(x) + 6 * j + 1.5 * j * sin(x / 66))
            stroke(cream, 0.19 / j, 1.2)
          }
          if (i < 2) continue
          const start = left ? between(-8, 180) : between(610, 806)
          const highlights = preview ? null : new Path2D()
          c.beginPath()
          for (let j = 0; j < 28; j++) {
            const x = start + j * 8,
              y0 = summit(x) + 4,
              r = between(5, 33) * min(2.1, 1 + 0.2 * i)
            for (let k = 0; k < 3; k++) {
              const foot = y0 - r * k * 0.24, span = r * (0.25 - k * 0.062)
              if (highlights && r > 29) {
                highlights.moveTo(x, foot - r * 0.52)
                highlights.lineTo(x + (x < sx ? span : -span) * 0.68, foot - r * 0.17)
              }
              c.moveTo(x, foot - r * 0.52)
              c.lineTo(x - span, foot)
              c.lineTo(x, foot - r * 0.064)
              c.lineTo(x + span, foot)
              c.closePath()
            }
          }
          fill(layer, 0.99)
          if (highlights) {
            c.strokeStyle = apricot
            c.globalAlpha = 0.58
            c.lineWidth = 1.25
            c.stroke(highlights)
          }
        }
        break
      }
      case 21: {
        // A shallow pond, with refracted light and translucent fins.
        wash(tone('#afeedf', '#13404e'), teal, tone('#296881', '#101f38'))
        mist(746, 178, 446, cream, 0.34)
        for (let j = 0; j < 16 * area; j++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(22, 74)
          for (let k = 0; k < 3; k++) ring(x, y, r + 12 * k, white, 0.27 - 0.07 * k, 1.7)
        }
        for (let j = 0; j < 18 * area; j++) {
          const x = rand() * w,
            y = rand() * h
          for (let k = 0; k < 3; k++) {
            c.beginPath()
            c.arc(x + k * 2, y + k * 5, between(33, 84), 2.3, 5.6)
            stroke(cream, 0.18, 1.5)
          }
        }
        for (let i = 0; i < Math.ceil(h / 375) * 3; i++) {
          c.save()
          const size = between(0.78, 1.38)
          c.translate(
            [213, 541, 799][i % 3] + between(-42, 42),
            [178, 279, 120][i % 3] + Math.floor(i / 3) * 371,
          )
          c.rotate(i * 2.4 + 0.7)
          c.scale(size, size)
          const red = i % 3 === 2 ? gold : tone('#ef5326', '#ed5b36')
          const body = () => {
            c.beginPath()
            c.moveTo(18, 97)
            c.bezierCurveTo(-4, 58, -41, 32, -37, -17)
            c.bezierCurveTo(-34, -63, -6, -103, 17, -79)
            c.bezierCurveTo(66, -27, 4, 28, 29, 93)
            c.closePath()
          }
          c.save()
          c.translate(13, 15)
          body()
          fill(ink, 0.19)
          c.restore()
          for (const s of [-1, 1]) {
            c.save()
            c.scale(s, 1)
            c.beginPath()
            c.moveTo(22, -31)
            c.bezierCurveTo(39, -23, 78, -12, 68, 19)
            c.quadraticCurveTo(39, 15, 20, -10)
            fill(gradient(-31, 21, cream, white + '98'), 0.71)
            stroke(cream, 0.75, 0.9)
            c.clip()
            for (let k = 0; k < 6; k++) {
              c.beginPath()
              c.moveTo(26, -26)
              c.quadraticCurveTo(42, -23 + k * 4, 64 - k * 3, 13 - k * 0.7)
              stroke(red, 0.56, 0.95)
            }
            c.restore()
            // Mirror the lobes around the curved peduncle, keeping every ray inside the membrane.
            c.save()
            c.translate(22, 88)
            c.rotate(-0.24)
            c.scale(s, 1)
            c.beginPath()
            c.moveTo(-2, -8)
            c.bezierCurveTo(11, 1, 38, 13, 42, 55)
            c.quadraticCurveTo(13, 44, -2, 9)
            c.closePath()
            fill(gradient(-8, 55, cream, cream + 'a8'), 0.96)
            c.clip()
            for (let k = 1; k <= 5; k++) {
              c.beginPath()
              c.moveTo(0, 0)
              c.quadraticCurveTo(5 + 4 * k, 12, 27 + 4 * k, 61 - k * 3)
              stroke(red, 0.6, 0.9)
            }
            c.restore()
          }
          body()
          const sheen = c.createLinearGradient(-37, 0, 40, 0)
          sheen.addColorStop(0, tone('#b6d5d3', '#749fa7'))
          sheen.addColorStop(0.48, cream)
          sheen.addColorStop(1, tone('#ecd7ab', '#cebfaa'))
          fill(sheen, 0.99)
          c.save()
          c.clip()
          for (const [x, y, r] of [
            [4, -63, 18],
            [-20, -30, 21],
            [10, -14, 26],
            [-15, 35, 20],
            [20, 63, 18],
          ]) {
            ellipse(x, y, r, r * 0.96, red, 1)
            ellipse(x + 9, y + 11, r * 0.55, r * 0.45, red, 0.92)
          }
          if (i % 3 !== 2)
            for (const [x, y, r] of [
              [-20, -32, 11],
              [25, 2, 13],
              [8, 43, 8],
              [-8, 6, 6],
            ])
              ellipse(x, y, r, r * 1.2, ink, 0.91)
          const back = c.createLinearGradient(-37, 0, 37, 0)
          back.addColorStop(0, ink + 'aa')
          back.addColorStop(0.42, white + '27')
          back.addColorStop(0.72, white + '00')
          back.addColorStop(1, ink + '66')
          c.fillStyle = back
          c.globalAlpha = 0.7
          c.fillRect(-39, -90, 92, 190)
          for (let row = 0; row < 15; row++) {
            c.beginPath()
            for (let j = -5; j <= 5; j++) {
              const x = j * 9 + 4.5 * (row % 2),
                y = -32 + 8 * row
              c.moveTo(x - 4, y)
              c.quadraticCurveTo(x, y + 8, x + 4, y)
            }
            stroke(ink, 0.31, 1.9)
            stroke(white, 0.62, 0.78)
          }
          c.beginPath()
          c.moveTo(0, -32)
          c.bezierCurveTo(-9, 10, 2, 30, 15, 60)
          stroke(white, 0.64, 2.4)
          for (const side of [-1, 1]) {
            c.beginPath()
            c.moveTo(side * 12, -37)
            c.quadraticCurveTo(side * 30, -39, side * 29, -51)
            stroke(ink, 0.52, 1.2)
          }
          c.restore()
          for (const s of [-1, 1]) {
            ellipse(s * 22, -62, 4, 5, ink, 1)
            ellipse(s * 22 - 1, -64, 1.35, 1.35, white, 1)
            c.beginPath()
            c.moveTo(s * 10, -78)
            c.quadraticCurveTo(s * 28, -88, s * 30, -72)
            stroke(cream, 0.8, 1.2)
          }
          c.restore()
        }
        const pads = Math.ceil(h / 196)
        for (let i = 0; i < 2 * pads; i++) {
          const x = i % 2 ? between(883, 1010) : between(-10, 127),
            y = (Math.floor(i / 2) + between(0.23, 0.77)) * h / pads,
            r = min(h / pads * 0.36, between(29, 78))
          ellipse(x + 4, y + 8, r, r, ink, 0.24)
          c.save()
          c.translate(x, y)
          c.rotate(rand() * tau)
          c.beginPath()
          c.moveTo(0, 0)
          c.arc(0, 0, r, 0.22, tau - 0.22)
          c.closePath()
          fill(gradient(-r, r, tone('#9bca72', '#528c75'), pine), 0.94)
          stroke(cream, 0.58, 1.6)
          for (let j = 1; j < 15; j++)
            line(0, 0, r * 0.94 * cos((j * tau) / 15), r * 0.94 * sin((j * tau) / 15), cream, 0.34, 0.93)
          c.beginPath()
          c.arc(0, 0, r * 0.85, 0.26, tau - 0.26)
          stroke(cream, 0.34, 0.94)
          for (const [u, v, size] of [[-0.2, -0.25, 0.096], [-0.4, -0.19, 0.047], [0.24, 0.5, 0.062]]) {
            ellipse(r * u, r * v, r * size, r * size, ink, 0.35)
            ring(r * u, r * v, r * size, cream, 0.91, 0.72)
            ellipse(r * (u - size * 0.36), r * (v - size * 0.35), r * size * 0.31, r * size * 0.31, white, 0.95)
          }
          if (!preview && i % 3 === 1) {
            c.translate(r * 0.56, 0)
            mist(0, 5, 45, pine, 0.7)
            for (let j = 0; j < 16; j++) {
              const a = j * PI / 8, length = j % 2 ? 19 : 28
              ellipse(length * 0.57 * cos(a), length * 0.57 * sin(a), length * 0.63, 7,
                j % 2 ? cream : tone('#ffbad1', '#ce77a2'), 0.96, a)
            }
            ellipse(0, 0, 8, 8, gold, 1)
            ring(0, 0, 5, cream, 0.8, 2)
          }
          c.restore()
        }
        break
      }
      case 22: {
        // Eclipse at altitude with curved coronal filaments and a diamond ring.
        const x = 562,
          y = min(center, 315),
          r = 144
        wash(tone('#65559b', '#08091d'), tone('#b75e8d', '#2f2147'), ink)
        mist(x, y, 681, tone('#ffc46a', '#bc4d5c'), 0.95)
        stars(h)
        const corona = c.createRadialGradient(x, y, r - 2, x, y, r * 2.4)
        for (const [j, v] of [white, cream, gold + 'b6', coral + '33', coral + '00'].entries())
          corona.addColorStop([0, 0.055, 0.26, 0.62, 1][j], v)
        ellipse(x, y, r * 2.4, r * 2.4, corona, 0.9)
        for (let i = 0; i < 330; i++) {
          const a = rand() * tau,
            l = between(28, 169) * (1 + 0.47 * cos(5 * a) + 0.18 * sin(11 * a))
          c.save()
          c.translate(x, y)
          c.rotate(a)
          c.beginPath()
          c.moveTo(r, 0)
          c.quadraticCurveTo(r + l * 0.44, l * 0.19 * sin(a * 7), r + l, l * 0.14 * cos(a * 6))
          stroke(i % 3 ? cream : white, between(0.07, 0.38), between(0.55, 2.5))
          c.restore()
        }
        for (let i = 0; i < 14; i++) {
          const a = tau * rand()
          c.save()
          c.translate(x, y)
          c.rotate(a)
          c.scale(1, 0.32 + 0.55 * sin(i * 2.49) ** 2)
          for (let j = 0; j < 5; j++) {
            c.beginPath()
            c.moveTo(r - 8, 0)
            c.bezierCurveTo(r + 6 + j * 4, 5, r + 15 + j * 3, 25, r - 11, 35)
            stroke(j === 4 ? gold : coral, 0.49, 1.4)
          }
          c.restore()
        }
        ellipse(x, y, r, r, gradient(y - r, y + r, ink, tone('#402950', '#1d182d')), 1)
        if (!preview) {
          // Earthshine just picks out the near limb opposite the diamond ring.
          const limb = c.createRadialGradient(x + 21, y - 15, r - 45, x, y, r)
          limb.addColorStop(0, lilac + '00')
          limb.addColorStop(0.86, lilac + '31')
          limb.addColorStop(1, coral + 'a0')
          ellipse(x, y, r, r, limb, 0.8)
        }
        ring(x, y, r - 2, lilac, 0.45, 1.65)
        ring(x, y, r + 1, cream, 1, 3)
        for (let i = 0; i < 17; i++) {
          const a = -0.99 + i * 0.043, bead = 1.5 + 1.1 * cos(i * 2.3)
          ellipse(x + r * cos(a), y + r * sin(a), bead, bead, white, 1)
        }
        const bx = x + 0.8 * r,
          by = y - 0.6 * r
        mist(bx, by, 86, white, 1)
        for (let i = 0; i < 4; i++) {
          const a = 0.13 + (i * PI) / 4,
            l = i % 2 ? 39 : 106
          for (const s of [-1, 1])
            shape(
              white,
              0.83,
              bx + 3 * cos(a + PI / 2),
              by + 3 * sin(a + PI / 2),
              bx - 3 * cos(a + PI / 2),
              by - 3 * sin(a + PI / 2),
              bx + s * l * cos(a),
              by + s * l * sin(a),
            )
        }
        ellipse(bx, by, 7, 7, white, 1)
        const floor = y + r + 72
        const peaks = max(5, Math.ceil((h - floor) / 158))
        const profileSteps = c.canvas.width >= 400 ? 300 : 100
        for (let j = 0; j < peaks; j++) {
          const level = floor + (j * (h - floor)) / peaks
          const relief = 1 + min(1, (h - floor) / 950) * j / peaks
          const gap = 0.5 + 0.24 * sin(j * 1.92)
          const facets = preview ? null : new Path2D()
          c.beginPath()
          for (let n = 0; n <= profileSteps; n++) {
            const k = 100 * n / profileSteps
            const d =
              level -
              123 * Math.abs(k / 100 - gap) * relief +
              28 * sin(k / (8 + 2 * cos(j)) + j * 1.8) +
              10 * cos(k / 4 - j) +
              4 * sin(k * 2.3 + j) + 2 * cos(4.9 * k + 2 * j) + sin(8.3 * k)
            c.lineTo(k * 10, d)
            if (facets && n % 4 === 0) {
              const u = k * 10, side = u < x ? 1 : -1
              const length = 9 + 46 * sin(k * 3.7 + j) ** 2
              facets.moveTo(u, d)
              facets.lineTo(u + side * 11, d + 5)
              facets.lineTo(u - side * length * 0.42, d + length)
              facets.closePath()
            }
          }
          stroke(cream, 0.54, 2.4)
          c.lineTo(w, h)
          c.lineTo(0, h)
          fill(gradient(level - 110, level + 97, ink, j + 1 === peaks ? ink : lilac), 0.8)
          if (j + 1 < peaks) fill(ink, (j / peaks) * 0.62)
          if (facets) {
            c.save()
            c.clip()
            c.fillStyle = j % 2 ? lilac : cream
            c.globalAlpha = j % 2 ? 0.29 : 0.14
            c.fill(facets)
            c.restore()
          }
        }
        break
      }
      case 23: {
        // Traceries are repeated around a leaded, twelve-lobed rose.
        const lead = tone('#223552', '#080d1d')
        const blue = tone('#335bba', '#213d82')
        const ruby = tone('#bd3155', '#892645')
        const emerald = tone('#219f93', '#136867')
        const glass = [blue, emerald, ruby, lilac]
        wash(lead, blue, lead)
        // Quatrefoils in the surrounding window panels continue below the main rose.
        for (let j = -3; j < (h - center) / 172 + 1; j++)
          for (let i = -3; i <= 3; i++) {
            const x = 500 + i * 172,
              y = center + j * 172
            if ((x - 500) ** 2 + (y - center) ** 2 < 360 ** 2) continue
            shape(blue, 0.89, x, y - 86, x + 86, y, x, y + 86, x - 86, y)
            stroke(gold, 0.67, 2.5)
            for (let k = 0; k < 4; k++) {
              const a = (k * PI) / 2
              ellipse(x + 30 * cos(a), y + 30 * sin(a), 23, 19, glass[((Math.abs(j) + Math.abs(i)) % 3) + 1], 0.92, a)
              stroke(lead, 1, 4)
              ellipse(x + 34 * cos(a), y + 34 * sin(a), 11, 8, cream, 0.67, a)
            }
            ellipse(x, y, 16, 16, gold, 1)
            ring(x, y, 17, lead, 1, 3)
          }
        c.save()
        c.translate(500, center)
        ellipse(0, 0, 454, 454, lead, 1)
        for (const r of [65, 206, 222, 333, 402, 440, 450]) ring(0, 0, r, gold, 0.95, r === 440 ? 6 : 2.6)
        function petal(start: number, end: number, wide: number, base: string, tip: string) {
          c.beginPath()
          c.moveTo(0, start)
          c.bezierCurveTo(-wide, start + (end - start) * 0.41, -wide, start + (end - start) * 0.69, 0, end)
          c.bezierCurveTo(wide, start + (end - start) * 0.69, wide, start + (end - start) * 0.41, 0, start)
          fill(gradient(start, end, base, tip, base), 0.97)
          stroke(lead, 1, 4)
          line(0, start, 0, end, lead, 0.67, 1.5)
          c.save()
          c.translate(0, start)
          c.beginPath()
          c.moveTo(0, 3)
          c.quadraticCurveTo(-wide * 1.26, (end - start) * 0.57, 0, end - start - 3)
          stroke(white, 0.49, 1.5)
          c.restore()
        }
        for (let i = 0; i < 12; i++) {
          c.rotate(tau / 12)
          const body = i % 2 ? blue : ruby
          petal(62, 211, 49, body, i % 2 ? sky : coral)
          petal(84, 191, 31, gold, cream)
          ellipse(0, 143, 9, 17, body, 0.98)
          stroke(lead, 1, 3)
          c.beginPath()
          c.arc(0, 273, 54, 0, tau)
          fill(emerald, 1)
          stroke(lead, 1, 5)
          ring(0, 273, 45, cream, 0.72, 2)
          for (let j = 0; j < 6; j++) {
            const a = (j * tau) / 6
            ellipse(24 * cos(a), 273 + 24 * sin(a), 16, 10, body, 0.95, a)
            stroke(lead, 1, 2)
            ellipse(29 * cos(a), 273 + 29 * sin(a), 6, 3, white, 0.65, a)
          }
          ellipse(0, 273, 13, 13, gold, 1)
          c.save()
          c.rotate(PI / 12)
          petal(127, 204, 21, emerald, sky)
          petal(204, 332, 28, body, lilac)
          ellipse(0, 270, 8, 16, cream, 0.82)
          c.restore()
        }
        for (let i = 0; i < 48; i++) {
          c.rotate(tau / 48)
          const col = i % 2 ? blue : glass[(i / 2) % 4]
          shape(col, 1, 0, 334, 25, 370, 0, 403, -25, 370)
          stroke(lead, 1, 4)
          shape(cream, 0.69, 0, 347, 10, 370, 0, 391, -10, 370)
          if (!preview) {
            shape(white, 0.43, -22, 370, 0, 338, -9, 370)
            shape(lead, 0.35, 22, 370, 0, 399, 9, 370)
            shape(white, 0.69, -9, 370, 0, 348, 0, 370)
            shape(col, 0.61, 9, 370, 0, 390, 0, 370)
          }
          ellipse(0, 421, 12, 12, i % 2 ? ruby : emerald, 1)
          ring(0, 421, 14, gold, 0.94, 2)
          ellipse(-3, 417, 3, 3, white, 0.93)
          if (i % 4 === 0) {
            ellipse(0, 216, 7, 7, cream, 1)
            ellipse(0, 73, 5, 5, cream, 1)
          }
        }
        for (let i = 0; i < 12; i++) {
          c.rotate(PI / 6)
          ellipse(0, 35, 9, 23, i % 2 ? coral : gold, 0.95)
          stroke(lead, 1, 2)
        }
        moon(0, 0, 17, cream)
        const shafts = c.createLinearGradient(-310, 0, 280, 0)
        shafts.addColorStop(0, white + '00')
        shafts.addColorStop(0.5, white + '88')
        shafts.addColorStop(1, white + '00')
        c.beginPath()
        c.arc(0, 0, 450, 0, tau)
        c.clip()
        for (let i = 0; i < 4; i++) {
          const x = -270 + i * 115
          shape(shafts, 0.29, x - 340, 460, x + 295, -460, x + 371, -460, x - 265, 460)
        }
        c.restore()
        break
      }
      case 24: {
        // Striped lighthouse, keeper's cottage and a wind-cut promontory.
        const nightSea = tone('#225179', '#09162f')
        const warm = tone('#ffd4ab', '#7d537d')
        const cold = tone('#9bd8de', '#1d5577')
        const base = depth + 16
        wash(sky, warm, teal)
        c.fillStyle = gradient(0, depth, sky, warm)
        c.fillRect(0, 0, w, depth)
        moon(730, depth * 0.51, 57, cream)
        for (let j = 0; j < 18; j++) {
          const x = rand() * w,
            y = between(21, depth * 0.72),
            r = between(18, 74)
          ellipse(x, y, r, 4, cream, 0.31)
          ellipse(x + r * 0.57, y + 6, r * 0.65, 2.1, white, 0.41)
        }
        birds(370, depth * 0.38)
        c.beginPath()
        c.moveTo(438, depth)
        for (let j = 44; j <= 100; j++)
          c.lineTo(10 * j, depth - (j - 44) * (0.48 + 0.35 * sin(j * 0.19)) + between(-5, 5))
        c.lineTo(w, depth)
        fill(lilac, 0.61)
        c.fillStyle = gradient(depth, h, cold, teal, nightSea)
        c.globalAlpha = 1
        c.fillRect(0, depth, w, h - depth)
        water(depth, 730, teal, cream)
        for (let i = 0; i < 108; i++) {
          const z = rand(),
            len = between(3, 17) + z * 34
          line(
            730 + between(-1, 1) * (14 + z * 134),
            depth + z * (h - depth),
            len,
            0,
            cream,
            0.39,
            between(0.8, 3),
          )
        }
        for (let i = 0; i < 7 * area; i++) {
          const y = depth + (0.09 + (i * 0.13) / area) * (h - depth)
          c.beginPath()
          for (let x = 0; x <= 1000; x += 14) c.lineTo(x, y + 8 * sin(x * 0.019 + i) + 2 * cos(x * 0.058 - i))
          stroke(white, 0.29, 1.4)
        }
        for (const [x, y, r] of [
          [542, depth + 38, 33],
          [860, depth + 93, 51],
        ]) {
          line(x, y, 0, -r, ink, 0.7, 1.5)
          shape(cream, 0.96, x - 2, y - r, x - 2, y - 3, x - r * 0.51, y - 3)
          shape(cream, 0.8, x + 2, y - r * 0.77, x + r * 0.36, y - 3, x + 2, y - 3)
          shape(
            ink,
            0.95,
            x - r * 0.64,
            y,
            x + r * 0.54,
            y,
            x + r * 0.37,
            y + r * 0.14,
            x - r * 0.44,
            y + r * 0.14,
          )
          shape(coral, 1, x, y - r, x + 0.31 * r, y - r * 0.92, x, y - r * 0.84)
          line(x - r * 0.37, y + r * 0.23, r * 0.95, 0, white, 0.92, 1.6)
          for (let j = 0; j < 7; j++) {
            const drift = r * 0.06 * sin(j * 2.6), length = r * (0.79 - j * 0.095)
            line(x - length / 2 + drift, y + r * (0.32 + j * 0.088), length, 0, cream, 0.51 - j * 0.064, 1.6)
          }
        }
        const x = 247,
          y = base - 211
        // Keep the porch and sill above the uneven rock lip.
        const sill = base - 23
        shape(warm, 1, 76, sill - 53, 175, sill - 53, 175, sill, 76, sill)
        shape(cream, 1, 64, sill - 53, 99, sill - 82, 130, sill - 53, 130, sill, 64, sill)
        line(148, sill - 67, 0, -28, ink, 1, 9)
        line(141, sill - 94, 14, 0, cream, 1, 4)
        shape(coral, 1, 99, sill - 82, 162, sill - 82, 188, sill - 51, 127, sill - 51)
        for (let j = 1; j < 8; j++) line(99 + j * 8, sill - 82, 27, 31, ink, 0.23, 1)
        line(61, sill - 51, 38, -31, ink, 0.91, 4)
        line(99, sill - 82, 30, 31, ink, 0.91, 4)
        line(99, sill - 32, 0, 32, ink, 0.9, 14)
        for (const j of [78, 118, 145, 164]) {
          line(j, sill - 39, 0, 17, ink, 1, 11)
          line(j, sill - 37, 0, 13, dark ? gold : sky, 1, 7)
          line(j - 4, sill - 31, 8, 0, ink, 1, 1.6)
        }
        ellipse(99, sill - 57, 6, 6, ink, 1)
        ellipse(99, sill - 57, 4, 4, dark ? gold : sky, 1)
        line(64, sill + 3, 111, 0, ink, 1, 9)
        const wall = c.createLinearGradient(x - 38, 0, x + 38, 0)
        wall.addColorStop(0, ink)
        wall.addColorStop(0.52, tone('#eddfcf', '#90a4bf'))
        wall.addColorStop(0.83, cream)
        wall.addColorStop(1, warm)
        shape(wall, 1, x - 21, y, x + 21, y, x + 39, base, x - 39, base)
        for (let i = 1; i < 4; i++) {
          const t = y + 42 * i + 10,
            r = 21 + ((t - y) * 18) / 211
          shape(coral, 1, x - r, t, x + r, t, x + r + 2.5, t + 28, x - r - 2.5, t + 28)
          shape(ink, 0.32, x - r, t, x - 4, t, x - 4, t + 28, x - r - 2.5, t + 28)
        }
        for (let i = 0; i < 4; i++) {
          const top = y + 13 + i * 42
          line(x + 9, top - 2, 0, 15, nightSea, 0.92, 8)
          line(x + 9, top, 0, 10, dark ? gold : sky, 0.96, 4.5)
          line(x + 4, top + 13, 10, 0, white, 0.88, 1.7)
        }
        line(x, base - 43, 0, 29, ink, 0.92, 16)
        line(x - 10, base - 43, 20, 0, cream, 0.93, 3)
        shape(ink, 1, x - 30, y - 42, x, y - 64, x + 30, y - 42)
        ellipse(x, y - 64, 4, 4, cream, 1)
        line(x, y - 64, 0, -19, ink, 1, 2)
        line(x, y - 78, 13, 0, ink, 0.85, 1.7)
        shape(ink, 1, x - 21, y - 42, x + 21, y - 42, x + 21, y, x - 21, y)
        shape(gold, 1, x - 18, y - 38, x + 18, y - 38, x + 18, y - 12, x - 18, y - 12)
        const beam = c.createLinearGradient(x, 0, w, 0)
        beam.addColorStop(0, cream)
        beam.addColorStop(0.74, cream + '43')
        beam.addColorStop(1, cream + '00')
        shape(beam, dark ? 0.64 : 0.48, x, y - 25, w, 20, w, depth * 0.85)
        if (!preview) {
          for (const end of [20, depth * 0.85])
            line(x, y - 25, w - x, end - y + 25, beam, 0.82, 1.5)
          for (let j = 0; j < 5; j++)
            line(x - 18, y - 36 + 5 * j, 36, 0, cream, 0.86, 1.5)
        }
        mist(x, y - 25, 115, cream, 0.72)
        ellipse(x, y - 25, 8, 8, cream, 1)
        for (let k = -1; k <= 1; k++) line(x + 11 * k, y - 40, 0, 29, ink, 0.59, 1.4)
        for (let k = -4; k <= 4; k++) line(x + k * 9, y - 15, 0, 16, ink, 0.93, 2)
        line(x - 37, y - 15, 74, 0, ink, 1, 2)
        line(x - 40, y, 80, 0, ink, 1, 7)
        const land = (a: number) => base - 8 + 5 * sin(a * 0.04) + max(0, a - 288) * 0.41
        const rock = tone('#554763', '#171b31')
        const shoreline = (u: number) => base + 172 - u * 0.113
        c.save()
        shape(rock, 1, 0, base - 19, 285, base - 17, 491, shoreline(491), 0, shoreline(0))
        c.clip()
        for (let i = 0; i < 23; i++) {
          const a = i * 21,
            b = land(a),
            r = between(65, 162)
          shape(
            i % 2 ? ink : rock,
            1,
            a - 24,
            b + 3,
            a - 3,
            b - 12,
            a + 31,
            b + 4,
            a + 13,
            b + r,
            a - 26,
            b + r + 8,
          )
          shape(lilac, 0.52, a - 3, b - 12, a + 31, b + 4, a + 13, b + r, a + 6, b + 27)
          line(a + 20, b + 16, -15, r * 0.65, cream, 0.43, 1.4)
          line(a - 9, b + 2, -11, r * 0.71, nightSea, 0.6, 3)
        }
        c.restore()
        for (let j = 0; j < 24; j++) {
          const u = j * 14
          ellipse(u, land(u) - 9, 21, 8, j % 3 ? pine : teal, 0.94)
        }
        for (let i = 0; i < 122; i++) {
          const a = between(-8, 498),
            b = shoreline(a) + between(-12, 9)
          ellipse(a, b, between(5, 28), between(1, 5), white, between(0.22, 0.83))
        }
        for (let i = 0; i < 20 * area; i++) {
          const a = rand() * w,
            b = base + between(128, max(129, h - base)),
            r = between(14, 69)
          ellipse(a, b + 2, r * 1.4, r * 0.25, white, 0.32)
          c.beginPath()
          c.ellipse(a, b, r * 1.22, r * 0.15, 0, 0.13, PI * 0.82)
          stroke(white, 0.73, 1.65)
          shape(rock, 1, a - r, b, a - r * 0.39, b - r * 0.43, a + r * 0.41, b - r * 0.31, a + r, b)
          shape(lilac, 0.67, a - r, b, a - r * 0.39, b - r * 0.43, a + r * 0.14, b - r * 0.35, a - r * 0.6, b)
          shape(ink, 0.65, a + r * 0.14, b - r * 0.35, a + r * 0.41, b - r * 0.31, a + r, b, a + r * 0.53, b)
          line(a - r * 0.4, b - r * 0.43, r * 0.79, r * 0.12, cream, 0.7, 1)
        }
        break
      }
      case 25: {
        // River festival — tiled roofs and warm light reflected in the current.
        const river = min(h * 0.79, 535)
        const dusk = tone('#916eab', '#402553')
        const red = tone('#be3946', '#982c44')
        wash(tone('#393c83', '#0b112d'), dusk)
        c.globalAlpha = 1
        c.fillStyle = gradient(0, river, tone('#4e569f', '#0e1231'), dusk, tone('#ffc397', '#bd5961'))
        c.fillRect(0, 0, w, river)
        stars(river)
        moon(710, river * 0.27, 42, cream)
        for (let i = 0; i < 18; i++) {
          const y = between(40, river * 0.72)
          ellipse(rand() * w, y, between(30, 178), between(1, 6), cream, 0.09)
        }
        ridge(river - 98, 34, dusk, 2)
        ridge(river - 69, 27, ink, 4)
        function pavilion(x: number, y: number, r: number) {
          shape(ink, 1, x - r * 0.72, y, x + r * 0.72, y, x + r * 0.72, river, x - r * 0.72, river)
          for (let j = -2; j <= 2; j++) {
            const v = x + j * r * 0.26
            line(v, y + 5, 0, r * 0.26, rand() < 0.18 ? coral : cream, 0.88, r * 0.19)
            line(v, y + 5, 0, r * 0.26, red, 0.68, 1.1)
          }
          line(x - r * 0.7, y + r * 0.22, 1.4 * r, 0, ink, 0.7, 1.3)
          c.beginPath()
          c.moveTo(x - r, y - 10)
          c.quadraticCurveTo(x - r * 0.69, y + 2, x - r * 0.25, y - r * 0.36)
          c.lineTo(x + r * 0.25, y - r * 0.36)
          c.quadraticCurveTo(x + r * 0.69, y + 2, x + r, y - 10)
          c.quadraticCurveTo(x + r * 0.91, y + 7, x, y + 4)
          c.quadraticCurveTo(x - r * 0.9, y + 7, x - r, y - 10)
          fill(ink, 1)
          stroke(gold, 0.78, 1.2)
          if (c.canvas.width >= 400) {
            c.save()
            c.clip()
            c.beginPath()
            for (let j = -7; j <= 7; j++) {
              c.moveTo(x + r * j * 0.031, y - r * 0.36)
              c.quadraticCurveTo(x + r * j * 0.054, y - 4, x + r * j * 0.137, y + 7)
            }
            stroke(gold, 0.48, 0.94)
            c.restore()
          }
          for (const side of [-1, 1]) {
            line(x + side * r * 0.8, y + 1, 0, 7, ink, 1, 1)
            ellipse(x + side * r * 0.8, y + 10, 3.4, 4.5, coral, 0.96)
            mist(x + side * r * 0.8, y + 10, 10, gold, 0.65)
          }
        }
        line(816, river - 239, 0, 64, ink, 1, 2.5)
        for (let j = 0; j < 7; j++) ellipse(816, river - 232 + j * 4.4, 2 + j * 0.71, 1.35, gold, 0.92)
        for (let j = 5; j >= 0; j--) pavilion(816, river - 32 - j * 31, 76 - j * 7)
        for (let x = 0; x < w + 64; x += 76) {
          const y = river - between(23, 59)
          pavilion(x, y, between(37, 63))
        }
        c.globalAlpha = 1
        c.fillStyle = gradient(river, h, ink, dusk, ink)
        c.fillRect(0, river, w, h - river)
        for (let j = 0; j < 94; j++) {
          const t = j / 94, y = river + t * min(h - river, 317)
          const x = 816 + sin(j * 1.41) * (1 + t) * 7, r = (49 - t * 23) * (0.64 + 0.21 * sin(j))
          line(x - r, y, 2 * r, 0, ink, 0.57 * (1 - t), 2.8)
          if (j % 3) line(x - r * cos(j), y, 4 + r * 0.45, 0, gold, 0.52 * (1 - t), 1.4)
        }
        for (let i = 0; i < 520 * area; i++) {
          const t = rand(),
            x = Math.round(rand() * 13) * 76 + between(-1, 1) * (8 + t * 42)
          line(
            x,
            river + t * (h - river),
            between(2, 22) * (1 + t),
            0,
            i % 5 === 0 ? white : gold,
            (1 - 0.64 * t) * between(0.06, 0.64),
            between(0.7, 3),
          )
        }
        function lantern(x: number, y: number, r: number) {
          c.save()
          c.translate(x, y)
          c.scale(r, r)
          c.rotate(between(-0.19, 0.19))
          mist(0, 0.24, 3.2, gold, 0.49)
          c.beginPath()
          c.moveTo(-0.61, 1)
          c.bezierCurveTo(-0.74, 0.21, -1.32, -1.24, 0, -1.26)
          c.bezierCurveTo(1.32, -1.24, 0.74, 0.21, 0.61, 1)
          c.closePath()
          fill(gradient(-1.26, 1, red, coral, gold, cream), 0.99)
          stroke(gold, 0.84, 0.022)
          c.save()
          c.clip()
          const roundness = c.createLinearGradient(-0.94, 0, 0.94, 0)
          roundness.addColorStop(0, ink + '83')
          roundness.addColorStop(0.35, cream + '29')
          roundness.addColorStop(0.57, gold + '09')
          roundness.addColorStop(1, red + '92')
          c.fillStyle = roundness
          c.globalAlpha = 0.91
          c.fillRect(-1, -1.3, 2, 2.31)
          if (!preview && r > 25) {
            // A pierced plum-blossom medallion on the nearest paper lanterns.
            ring(0, -0.06, 0.32, red, 0.58, 0.024)
            ring(0, -0.06, 0.28, cream, 0.86, 0.016)
            for (let j = 0; j < 5; j++) {
              const a = j * tau / 5 - PI / 2
              ellipse(0.14 * cos(a), -0.06 + 0.14 * sin(a), 0.101, 0.069, red, 0.52, a)
            }
            ellipse(0, -0.06, 0.062, 0.062, cream, 1)
          }
          for (const f of [-0.52, -0.21, 0.21, 0.52]) {
            c.beginPath()
            c.moveTo(f * 0.43, -1.21)
            c.quadraticCurveTo(f * 1.72, -0.83, f * 0.94, 1)
            stroke(red, 0.42, 0.018)
          }
          for (const b of [-0.82, -0.73, 0.71]) {
            c.beginPath()
            c.moveTo(-0.8, b)
            c.quadraticCurveTo(0, b + 0.21, 0.8, b)
            stroke(cream, 0.51, 0.015)
          }
          c.restore()
          ellipse(0, 1, 0.611, 0.135, red, 1)
          stroke(gold, 1, 0.032)
          line(-0.55, 1, 1.1, 0, ink, 0.74, 0.022)
          c.beginPath()
          c.moveTo(0, 1.09)
          c.bezierCurveTo(-0.2, 1, -0.01, 0.81, 0.021, 0.61)
          c.bezierCurveTo(-0.012, 0.87, 0.24, 0.99, 0, 1.09)
          fill(cream, 1)
          mist(0, 0.87, 0.54, cream, 1)
          c.restore()
        }
        for (let i = 0; i < 24; i++) {
          const x = rand() * w, y = between(30, river * 0.78), r = between(3, 15)
          if (Math.hypot(x - 710, y - river * 0.27) > 45 + r * 1.3) lantern(x, y, r)
        }
        for (const [x, y, r] of [
          [157, 115, 61],
          [284, 271, 35],
          [543, 171, 26],
          [900, 79, 41],
          [640, 364, 56],
        ])
          lantern(x, y, r)
        // Floating lotus lights are supported by the water, with broken reflections below.
        for (let y = river + 55; y < h; y += 145) {
          const x = between(78, w - 78), r = min(47, 8 + (y - river) * 0.035)
          for (let j = 0; j < 10; j++) {
            const k = r * between(0.2, 1.3)
            line(x - k * 0.5, y + (j + 1) * r * 0.24, k, 0, gold, 0.58 - j * 0.049, r * 0.08)
          }
          mist(x, y, r * 2.4, gold, 0.48)
          for (const sign of [-1, 1]) {
            ellipse(x + sign * r * 0.54, y - r * 0.21, r * 0.62, r * 0.24, coral, 1, -sign * 0.42)
            ellipse(x + sign * r * 0.26, y - r * 0.29, r * 0.5, r * 0.2, gold, 1, -sign * 0.95)
          }
          ellipse(x, y - r * 0.64, r * 0.14, r * 0.31, cream, 1)
          line(x - r, y, 2 * r, 0, cream, 0.62, 1)
        }
        break
      }
      case 26: {
        // Pearlescent films. Keep the highlight direction consistent across spheres.
        const pink = tone('#fa8acb', '#f476c4'),
          aqua = tone('#45e7de', '#42d8dd')
        wash(tone('#c6c9fa', '#162241'), tone('#ffe2ee', '#522a67'), tone('#96e0ec', '#0f4664'))
        for (let i = 0; i < 32 * area; i++)
          mist(rand() * w, rand() * h, between(40, 280), i % 2 ? white : pink, between(0.07, 0.44))
        for (let i = 0; i < 72 * area; i++) {
          const r = between(1, 16)
          ellipse(rand() * w, rand() * h, r, r, white, between(0.04, 0.35))
        }
        function bubble(x: number, y: number, r: number) {
          c.save()
          c.translate(x, y)
          c.scale(r, r)
          const skin = c.createRadialGradient(0.05, -0.07, 0, 0, 0, 1)
          for (const [a, color] of [
            [0, white + '00'],
            [0.52, white + '14'],
            [0.76, lilac + '3d'],
            [0.89, pink + '63'],
            [0.96, aqua + '74'],
            [1, white + 'df'],
          ] as const)
            skin.addColorStop(a, color)
          ellipse(0, 0, 1, 1, skin, 0.94)
          c.clip()
          mist(0.45, 0.51, 0.78, aqua, 0.52)
          mist(-0.68, -0.36, 0.65, white, 0.54)
          c.lineCap = 'round'
          if (r >= 50) {
            // Thin film fringes taper toward the centre instead of repeating the rim.
            const shift = sin(x * 0.027 + y * 0.039)
            for (const sign of [-1, 1]) {
              c.save()
              c.rotate(shift * 0.37 + (sign < 0 ? PI : 0))
              const fringe = c.createLinearGradient(-1, 0, 1, 0)
              for (const [i, col] of [white + '00', aqua, pink, gold, white + '00'].entries())
                fringe.addColorStop(i / 4, col)
              for (let i = 0; i < 6; i++) {
                const offset = i * 0.024
                c.beginPath()
                c.moveTo(-1, 0.23 + offset)
                c.bezierCurveTo(-0.6, 1.01 + offset, 0.52, 0.87 - offset, 1, 0.24 + offset)
                stroke(fringe, 0.32 - 0.04 * i, i === 1 ? 0.029 : 0.01)
              }
              c.restore()
            }
          }
          const rim = c.createLinearGradient(-0.9, -0.4, 0.9, 0.4)
          for (const [i, v] of [aqua, white, pink, gold, aqua, lilac, pink, white].entries())
            rim.addColorStop(i / 7, v)
          if (!preview && r > 60) {
            // Swirling colour bands in the lower pool of the soap film.
            for (let j = 0; j < 8; j++) {
              const v = j * 0.036
              c.beginPath()
              c.moveTo(-0.99, -0.18 + v)
              c.bezierCurveTo(-0.54, 0.81 + v, 0.28, 0.04 + v, 0.92, 0.41 - v)
              stroke(rim, 0.24 - j * 0.022, j % 3 ? 0.011 : 0.043)
            }
            ellipse(-0.62, -0.35, 0.052, 0.118, white, 0.72, 0.55)
          }
          for (let i = 0; i < 4; i++) {
            c.beginPath()
            c.arc(0, 0, [0.985, 0.955, 0.844, 0.802][i], 0, tau)
            stroke(rim, [0.96, 0.45, 0.32, 0.14][i], [0.017, 0.029, 0.065, 0.018][i])
          }
          for (const [radius, start, end, width] of [
            [0.887, 3.48, 4.47, 0.054],
            [0.811, 3.78, 4.29, 0.022],
            [0.922, 5.34, 5.66, 0.021],
            [0.947, 0.52, 1.67, 0.023],
            [0.833, 0.61, 1.46, 0.066],
          ]) {
            c.beginPath()
            c.arc(0, 0, radius, start, end)
            stroke(start < 1 ? rim : white, 0.88, width)
          }
          ellipse(-0.41, -0.61, 0.188, 0.056, white, 0.83, -0.49)
          ellipse(-0.23, -0.71, 0.031, 0.024, white, 0.87)
          ellipse(-0.31, -0.68, 0.019, 0.012, white, 0.83)
          ellipse(-0.16, -0.735, 0.012, 0.009, white, 0.86)
          ellipse(0.52, 0.52, 0.23, 0.055, cream, 0.61, -0.74)
          c.restore()
          if (r > 83) {
            const a = x - r * 0.69,
              b = y - r * 0.69
            mist(a, b, 42, white, 0.85)
            shape(
              white,
              0.93,
              a - 14,
              b,
              a - 2,
              b - 2,
              a,
              b - 24,
              a + 2,
              b - 2,
              a + 14,
              b,
              a + 2,
              b + 2,
              a,
              b + 24,
              a - 2,
              b + 2,
            )
          }
        }
        for (let i = 0; i < 14 * area; i++) bubble(rand() * w, rand() * h, between(8, 53))
        for (const [x, y, r] of [
          [155, 264, 134],
          [317, 111, 52],
          [795, 226, 192],
          [565, 381, 73],
          [329, 502, 118],
          [877, 537, 46],
        ])
          bubble(x, y, r)
        for (let y = 760; y < h + 100; y += 290) bubble(between(80, w - 80), y, between(95, 212))
        break
      }
      case 27: {
        // Gilded fans, each bearing a painted miniature.
        wash(tone('#f5d9b6', '#28182e'), tone('#efafa9', '#673756'))
        for (let row = 0; row < h / 221 + 1; row++) {
          for (let j = 0; j < 4; j++) {
            const x = j * 392 + (row % 2 ? -34 : 162),
              y = 224 + row * 221
            if (x > w + 228) continue
            const n = (row + j) % 4,
              col = [teal, coral, lilac, ink][n]
            c.save()
            c.translate(x, y)
            c.beginPath()
            c.arc(0, 0, 226, PI, tau)
            c.closePath()
            fill(gradient(-226, 0, col, col, ink), 1)
            stroke(gold, 0.92, 4)
            c.clip()
            if (n % 2 === 0) {
              ellipse(56, -136, 37, 37, cream, 0.92)
              if (!preview) {
                for (let b = 0; b < 5; b++) {
                  const u = -122 + 29 * b, v = -142 - 24 * sin(b * 0.83)
                  c.beginPath()
                  c.moveTo(u - 11, v - 3)
                  c.quadraticCurveTo(u - 4, v - 4, u, v + 3)
                  c.quadraticCurveTo(u + 2, v - 5, u + 9, v - 7)
                  stroke(ink, 0.89, 2.4)
                }
              }
              for (let k = 0; k < 3; k++) {
                c.beginPath()
                for (let v = -222; v <= 226; v += 4)
                  c.lineTo(v, -100 + k * 26 + 33 * sin(v / 54 + k) + 9 * sin(v / 22) + between(-1, 1))
                c.lineTo(226, 0)
                c.lineTo(-222, 0)
                fill(k === 0 ? white : ink, k === 0 ? 0.43 : 0.62)
                stroke(gold, 0.75, 1.6)
              }
              for (let k = 0; k < 19; k++)
                line(between(-142, 105), between(-75, -30), between(8, 46), 0, cream, 0.4, 1)
            } else {
              // Sample the same branch geometry for the ink stroke and its side shoots.
              const branch = (t: number) => {
                const m = 1 - t
                return [-212 * m * m - 110 * m * t + 117 * t * t, -36 * m * m - 138 * m * t - 162 * t * t]
              }
              c.beginPath()
              c.moveTo(-212, -36)
              c.quadraticCurveTo(-55, -69, 117, -162)
              const twig = n === 3 ? gold : ink
              stroke(twig, 0.95, 5)
              stroke(cream, 0.48, 1)
              for (let i = 0; i < 15; i++) {
                const [u, v] = branch(between(0.16, 0.93))
                const xx = u + between(-39, 56),
                  yy = v + between(-42, 31)
                line(u, v, xx - u, yy - v, twig, 0.85, 2)
                const angle = Math.atan2(yy - v, xx - u) + (i % 2 ? 0.72 : -0.72)
                ellipse((u + xx) / 2 + 8 * cos(angle), (v + yy) / 2 + 8 * sin(angle), 8.5, 3.1, gold, 0.88, angle)
                for (let petal = 0; petal < 5; petal++) {
                  const a = (tau * petal) / 5
                  ellipse(xx + 7 * cos(a), yy + 7 * sin(a), 6.5, 4.8, cream, 0.9, a)
                }
                ellipse(xx, yy, 4, 4, coral, 0.99)
                if (c.canvas.width >= 400) {
                  for (let k = 0; k < 5; k++) {
                    const a = tau * (k + 0.5) / 5
                    ellipse(xx + 4.4 * cos(a), yy + 4.4 * sin(a), 1.1, 1.1, gold, 1)
                  }
                }
              }
            }
            for (let k = 0; k < 28; k++) {
              const a = PI + (k * PI) / 28,
                b = a + PI / 28
              shape(k % 2 ? white : ink, 0.14, 0, 0, 227 * cos(a), 227 * sin(a), 227 * cos(b), 227 * sin(b))
              line(0, 0, 224 * cos(a), 224 * sin(a), gold, 0.62, 1.3)
              ellipse(213 * cos(a), 213 * sin(a), 2, 2, cream, 0.94)
              if (!preview) {
                const mid = (a + b) / 2
                ellipse(213 * cos(mid), 213 * sin(mid), 3, 7, gold, 0.94, mid)
              }
            }
            for (const r of [60, 68, 206, 220]) {
              c.beginPath()
              c.arc(0, 0, r, PI, tau)
              stroke(cream, 0.83, 1.8)
            }
            ellipse(0, 0, 41, 41, ink, 0.82)
            for (let u = 0; u <= 14; u++)
              line(0, 0, 61 * cos((PI * u) / 14), -61 * sin((PI * u) / 14), gold, 0.96, 3)
            ellipse(0, 0, 12, 12, gold, 1)
            ring(0, 0, 8, ink, 0.77, 1.7)
            ellipse(0, 0, 5, 5, cream, 1)
            c.restore()
          }
        }
        break
      }
      case 28: {
        // Shallow turquoise water over wind-combed sand.
        const sand = tone('#f7d6a2', '#955d4c'),
          shallows = tone('#54ddd1', '#2b9091'),
          sea = tone('#158bb0', '#132d55')
        wash(sand, tone('#ffedc6', '#69475a'), sand)
        const coast = (y: number) => 336 + 101 * sin(y / 185) + 57 * sin(y / 71) + 11 * sin(y / 19)
        for (let j = 0; j < 65 * area; j++) {
          const y = rand() * h
          c.beginPath()
          c.moveTo(-5, y)
          c.quadraticCurveTo(116, y + 51, 410, y - 70)
          stroke(j % 2 ? cream : gold, 0.26, between(1, 3))
        }
        for (let i = 0; i < 690 * area; i++) {
          const x = rand() * 455,
            y = rand() * h,
            r = between(0.5, 3.4)
          ellipse(x, y, r, r * 0.53, i % 2 ? cream : ink, 0.28, -0.21)
        }
        for (let y = 85; y < h; y += 205) {
          c.save()
          c.translate(between(60, 193), y)
          c.rotate(rand() * PI)
          const r = between(14, 36)
          mist(0, -r * 0.24, r * 1.12, ink, 0.24)
          if (rand() < 0.54) {
            for (let i = 0; i < 5; i++) {
              c.rotate(tau / 5)
              c.beginPath()
              c.moveTo(-r * 0.33, 0)
              c.bezierCurveTo(-r * 0.17, -r * 0.5, -r * 0.07, -r, 0, -r)
              c.bezierCurveTo(r * 0.09, -r, r * 0.17, -r * 0.46, r * 0.33, 0)
              fill(gradient(-r, 0, gold, coral), 1)
              for (let j = 1; j < 6; j++) ellipse(0, -j * r * 0.14, r * 0.04, r * 0.04, cream, 0.86)
            }
          } else {
            c.beginPath()
            c.moveTo(0, 0)
            c.arc(0, 0, r, -2.53, -0.61)
            c.closePath()
            fill(gradient(-r, 0, cream, coral), 0.92)
            for (let i = -5; i < 6; i++) {
              const u = r * sin(i * 0.18), v = -r * cos(i * 0.18)
              line(0, 0, u, v, white, 0.86, 1.4)
              ellipse(u, v, 0.087 * r, 0.071 * r, cream, 0.94, i * 0.18)
            }
          }
          c.restore()
        }
        const seaGradient = c.createLinearGradient(160, 0, w, 0)
        ;[white, shallows, teal, sea].forEach((v, i) => seaGradient.addColorStop(i / 3, v))
        for (const offset of [-43, 0]) {
          c.beginPath()
          for (let y = 0; y <= h + 4; y += 4) c.lineTo(coast(y) + offset + 2 * sin(y / 3.9), y)
          c.lineTo(w, h)
          c.lineTo(w, 0)
          c.closePath()
          fill(offset ? ink : seaGradient, offset ? 0.13 : 1)
        }
        c.save()
        c.clip()
        if (!preview) {
          // A translucent shelf follows the beach beneath the first wave.
          c.beginPath()
          for (let y = 0; y <= h + 6; y += 6)
            c.lineTo(coast(y) + 72 + 31 * sin(y / 56) + 9 * cos(y / 14), y)
          c.lineTo(0, h + 6)
          c.lineTo(0, 0)
          fill(shallows, 0.4)
          for (let j = 0; j < 6; j++) {
            c.beginPath()
            for (let y = 0; y <= h + 8; y += 8)
              c.lineTo(coast(y) + 20 + 13 * j + 22 * sin(y / 56 + j / 7) + 8 * cos(y / 14), y)
            stroke(cream, 0.26 - j * 0.03, 1.7)
          }
        }
        for (let i = 0; i < 290 * area; i++) {
          const x = between(335, 1000),
            y = rand() * h,
            r = between(12, 80)
          c.beginPath()
          c.moveTo(x, y)
          c.bezierCurveTo(x + r * 0.33, y - 23, x + r * 0.57, y + 12, x + r, y - 13)
          stroke(white, between(0.07, 0.29), between(0.5, 2.3))
        }
        c.restore()
        c.lineJoin = 'round'
        for (let k = 0; k < 3; k++) {
          const edge = (y: number) => coast(y) + k * (156 + 33 * sin(y / 93 + k)) + 5 * sin(y / 4)
          const foam = 1 - k * 0.26
          for (let i = 0; i < 6; i++) {
            c.beginPath()
            for (let y = 0; y < h + 4; y += 3)
              c.lineTo(edge(y) + i * 7 + between(-2, 2) + i * 3 * cos(y / 28 + i), y)
            stroke(white, foam * (i === 0 ? 0.94 : 0.32), i === 0 ? 9 : between(1, 4))
          }
          if (c.canvas.width >= 400) {
            c.beginPath()
            for (let y = 0; y < h; y += 9) {
              const u = edge(y) + 5, len = 7 + 22 * sin(y / 38) ** 2
              c.moveTo(u, y)
              c.quadraticCurveTo(u + len, y - 7, edge(y + 9) + 5, y + 9)
            }
            stroke(white, 0.58 * foam, 1.4)
          }
          for (let i = 0; i < 220 * area; i++) {
            const y = rand() * h,
              x = edge(y) + rand() ** 2 * 93,
              r = between(0.8, 6.6)
            if (i % 4 === 0) ring(x, y, r, white, 0.78 * foam, 1.4)
            else ellipse(x, y, r, r * 0.67, white, 0.71 * foam)
          }
        }
        break
      }
      case 29: {
        // Backlit seed clocks. Sparse outer tufts drift towards the light.
        const light = tone('#fff6c9', '#b0d9c7'),
          stalk = tone('#4e8653', '#163e3d')
        wash(tone('#7cbdd7', '#162747'), tone('#bee3cc', '#2d666a'), stalk)
        mist(572, center * 0.4, 451, light, 0.84)
        for (let i = 0; i < 75 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(4, 43)
          ellipse(x, y, r, r, cream, between(0.045, 0.18))
          ring(x, y, r, white, 0.15, 1.8)
        }
        for (let i = 0; i < 84; i++) {
          const x = rand() * w,
            y = between(h * 0.61, h),
            dx = between(-160, 83)
          c.beginPath()
          c.moveTo(x, h)
          const tilt = dx * 0.004
          c.quadraticCurveTo(x + dx - 40 * sin(tilt), y + 40 * cos(tilt), x + dx, y)
          stroke(i % 2 ? pine : cream, 0.42, between(0.7, 3))
          const length = between(11, 31)
          ellipse(x + dx + length * sin(tilt), y - length * cos(tilt), 3, length, gold, 0.67, tilt)
        }
        function seedHead(x: number, y: number, r: number, a: number, opacity: number) {
          c.beginPath()
          for (let i = -5; i <= 5; i++) {
            const b = a + i * 0.24
            c.moveTo(x, y)
            c.quadraticCurveTo(
              x + r * 0.56 * cos(b),
              y + r * 0.56 * sin(b),
              x + r * (cos(b) + 0.28 * cos(a)),
              y + r * (sin(b) + 0.28 * sin(a)),
            )
          }
          stroke(white, opacity, max(0.75, r * 0.058))
          ellipse(x, y, r * 0.13, r * 0.13, cream, opacity)
        }
        const clocks = [[768, center * 0.58, 107], [204, center, 142], [651, h * 0.8, 126]]
        for (const [x, y, r] of clocks) {
          c.beginPath()
          c.moveTo(x, y)
          c.bezierCurveTo(x - 105, y + 195, x + 82, h * 0.92, x + 60, h)
          stroke(stalk, 0.96, 8)
          stroke(light, 0.52, 2)
          mist(x, y, 1.7 * r, cream, 0.65)
          ellipse(x, y, r * 0.16, r * 0.16, gold, 1)
          if (!preview) {
            // The fine outer hairs catch the light behind the airy seed crown.
            c.beginPath()
            for (let j = 0; j < 96; j++) {
              const a = j * tau / 96, end = r * (1.11 + 0.08 * cos(j * 4.2))
              c.moveTo(x + r * 0.79 * cos(a), y + r * 0.79 * sin(a))
              c.quadraticCurveTo(x + r * cos(a), y + r * sin(a), x + end * cos(a + 0.04), y + end * sin(a + 0.04))
            }
            stroke(white, 0.79, 0.94)
          }
          const seeds = Array.from({ length: 116 }, (_, j) => {
            const a = j * 2.399963,
              s = r * Math.sqrt(1 - ((j + 0.3) / 116) ** 2) * between(0.91, 1.01)
            return { a, u: x + cos(a) * s, v: y + sin(a) * s }
          })
          c.beginPath()
          for (const { u, v } of seeds) {
            c.moveTo(x, y)
            c.lineTo(u, v)
          }
          stroke(cream, 0.86, 1.25)
          for (const { a, u, v } of seeds) {
            line(x, y, (u - x) * 0.18, (v - y) * 0.18, stalk, 0.58, 1.25)
            const fan = r * (0.109 + 0.027 * cos(a * 3.8))
            seedHead(u, v, fan, a, 0.97)
            if (c.canvas.width >= 400) {
              const q = a + 0.3 * sin(a)
              ellipse(u + fan * cos(q), v + fan * sin(q), 1.15, 1.15, light, 0.91)
            }
          }
        }
        for (let i = 0; i < 24 * area; i++) {
          const x = between(325, 978),
            y = rand() * h,
            a = between(-1.47, -0.49),
            r = between(10, 26)
          if (clocks.some(([cx, cy, radius]) => Math.hypot(cx - x, cy - y) < radius + 2 * r)) continue
          const dx = cos(a) * r * 1.6,
            dy = sin(a) * r * 1.6
          line(x, y, -dx, -dy, white, 0.91, 1.6)
          ellipse(x - dx, y - dy, r * 0.084, r * 0.29, stalk, 0.95, a + PI / 2)
          seedHead(x, y, r, a, 0.97)
        }
        break
      }
      case 30: {
        const segments = c.canvas.width >= 400 ? 384 : 144
        // Contours are successive cuts through the same landform, not overlapping rings.
        const jade = tone('#63bda8', '#28606a'),
          moss = tone('#cee7ba', '#377c76')
        wash(tone('#b4ebea', '#10253e'), teal, tone('#86d2c5', '#133f55'))
        for (let i = 0; i < 180 * area; i++) {
          const x = rand() * w,
            y = rand() * h
          line(x, y, between(6, 38), -3, cream, 0.18, 1)
        }
        for (let j = 0; j < Math.ceil(h / 338) + 1; j++) {
          const x = j % 2 ? 916 : 91,
            y = 95 + j * 338
          for (let k = 28; k > 0; k--) {
            const t = k / 28
            c.beginPath()
            for (let i = 0; i < segments; i++) {
              const a = (i * tau) / segments
              const r =
                t * (332 + 52 * sin(a * 3 + j) + 31 * cos(a * 5 + j) + 16 * cos(a * 9) + 8 * sin(a * 17 + j))
              c.lineTo(x + r * cos(a) * 1.28 + t * 38 * sin(j), y + r * sin(a) * 0.92 + t * 42 * cos(a * 2 + j))
            }
            c.closePath()
            if (k === 28) {
              if (!preview) {
                stroke(ink, 0.13, 62)
                c.setLineDash([2, 6])
                stroke(cream, 0.39, 46)
                c.setLineDash([])
                stroke(teal, 0.8, 42)
              }
              stroke(white, 0.22, 29)
              stroke(cream, 0.58, 10)
            }
            // Opaque terraces erase the hills underneath before fine lines are drawn.
            const palette = [cream, moss, jade, teal, pine]
            const band = Math.floor((k - 1) / 6)
            if (k === 28 || !(k % 6)) {
              fill(gradient(y - 325 * t, y + 280 * t, palette[band], palette[min(4, band + 1)]), 1)
              if (!preview) {
                const relief = c.createLinearGradient(x - 320 * t, y - 160 * t, x + 260 * t, y + 260 * t)
                relief.addColorStop(0, white + '66')
                relief.addColorStop(0.5, jade + '00')
                relief.addColorStop(1, ink + '77')
                fill(relief, 1)
              }
            }
            stroke(k % 6 ? cream : gold, k % 6 ? 0.6 : 0.92, k % 6 ? 1 : 2.6)
          }
          shape(ink, 0.87, x, y - 14, x + 11, y + 7, x - 11, y + 7)
          ring(x, y, 18, ink, 0.82, 1.5)
          shape(cream, 0.56, x, y - 13, x, y + 2, x - 10, y + 6)
          for (let t = 0; t < 12; t++) {
            const a = t * PI / 6, len = t % 3 ? 3 : 7
            line(x + 20 * cos(a), y + 20 * sin(a), len * cos(a), len * sin(a), ink, 0.79, 1.2)
          }
        }
        c.beginPath()
        const trail = (y: number) => 502 + 86 * sin((y - 190) / 111) + 23 * cos(y / 51)
        for (let y = -5; y <= h + 5; y += 5) c.lineTo(trail(y), y)
        stroke(ink, 0.23, 5)
        c.setLineDash([2, 10])
        c.lineCap = 'round'
        stroke(cream, 0.94, 3)
        c.setLineDash([])
        for (let y = 153; y < h; y += 317) {
          ellipse(trail(y), y, 7, 7, ink, 0.94)
          ring(trail(y), y, 8, cream, 0.96, 2)
          ellipse(trail(y), y, 3, 3, gold, 1)
        }
        break
      }
      case 31: {
        // Transparent hexagonal quartz with a different facet facing the light on each side.
        const blue = tone('#528ee0', '#233b78'),
          aqua = tone('#87eee9', '#207c99')
        wash(lilac, sky, aqua, blue)
        mist(328, 240, 557, white, 0.8)
        for (let j = 0; j < Math.ceil(h / 446); j++) {
          for (let i = -1; i < 8; i++) {
            const x = i * 156 + between(-66, 66),
              y = j * 446 + between(-54, 242),
              r = between(66, 155)
            c.save()
            c.translate(x, y)
            c.rotate(between(-0.56, 0.56))
            c.scale(r / 100, r / 100)
            const cool = i % 2 ? lilac : aqua
            shape(gradient(-150, 0, white, cool), 0.96, 0, -150, -26, -30, -100, 0, -64, -103)
            shape(gradient(-150, 0, blue, white), 0.95, 0, -150, 73, -100, 100, -16, 52, -48)
            shape(gradient(-150, -30, cool, white), 0.93, 0, -150, 52, -48, -26, -30)
            if (!preview) {
              // Split the crown along the same edges as the three lower facets.
              shape(white, 0.38, -64, -103, -26, -30, -53, -50)
              shape(lilac, 0.47, 0, -150, -53, -50, -64, -103)
              shape(aqua, 0.5, 73, -100, 52, -48, 86, -58)
              shape(blue, 0.32, 0, -150, 73, -100, 52, -48)
              shape(cream, 0.46, 0, -150, 10, -58, -26, -30)
              line(-64, -103, 38, 73, white, 0.74, 1)
              line(73, -100, -21, 52, white, 0.72, 1)
            }
            shape(gradient(-44, 438, white, blue, cool), 0.86, -100, 0, -26, -30, -26, 530, -100, 530)
            shape(gradient(-48, 413, cool, white, blue), 0.74, -26, -30, 52, -48, 52, 530, -26, 530)
            shape(gradient(-48, 441, blue, lilac, aqua), 0.82, 52, -48, 100, -16, 100, 530, 52, 530)
            // Clip the internal refractions to the prism, below the crown.
            c.save()
            shape(white, 0, -100, 0, -26, -30, 52, -48, 100, -16, 100, 530, -100, 530)
            c.clip()
            for (let k = 0; k < 9; k++) {
              const y = between(10, 374)
              shape(k % 3 ? white : cool, between(0.07, 0.36), -100, y, -26, y - 43, 52, y - 84, -26, y - 19)
              line(-26, y - 19, 78, -65, white, 0.42, 0.9)
            }
            if (c.canvas.width >= 400) {
              const shine = c.createLinearGradient(-80, 175, 70, 120)
              shine.addColorStop(0, white + '00')
              shine.addColorStop(0.46, white + '88')
              shine.addColorStop(0.56, aqua + '33')
              shine.addColorStop(1, white + '00')
              for (let j = 0; j < 5; j++) {
                const edge = 48 + 68 * j
                shape(shine, 0.68, -100, edge, 100, edge - 94, 100, edge - 75, -100, edge + 4)
                line(-100, edge + 10, 200, -87, white, 0.48, 0.75)
              }
            }
            c.restore()
            for (const [u, v] of [
              [-100, 0],
              [-26, -30],
              [52, -48],
              [100, -16],
            ]) {
              line(u, v, 0, 530 - v, white, 0.76, 1.6)
              line(u, v, -u, -150 - v, white, 0.74, 1.1)
            }
            line(-100, 0, 74, -30, white, 0.95, 2)
            line(-26, -30, 78, -18, white, 0.95, 2)
            line(52, -48, 48, 32, white, 0.95, 2)
            c.restore()
          }
        }
        for (let i = 0; i < 18 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(6, 38)
          mist(x, y, r * 1.8, white, 0.64)
          {
            shape(white, 0.92, x, y - r, x + 2, y, x, y + r, x - 2, y)
            shape(white, 0.92, x - r * 0.68, y, x, y - 1.7, x + r * 0.68, y, x, y + 1.7)
          }
        }
        break
      }
      case 32: {
        const y = depth - 24,
          x = 682
        const dusk = tone('#f5a6ac', '#705678'),
          blue = tone('#5369ac', '#293764')
        wash(ink, blue, ink)
        shape(gradient(0, y + 96, ink, blue, lilac, dusk), 1, 0, 0, w, 0, w, y + 96, 0, y + 96)
        for (let i = 0; i < 29; i++) {
          const u = rand() * w
          mist(u, 258 - u * 0.31 + between(-36, 36), between(43, 155), i % 2 ? lilac : sky, 0.16)
        }
        stars(y)
        if (!preview) {
          // A faint chain of stars following the diagonal haze above the observatory.
          const chain = [[58, 162], [129, 123], [213, 151], [264, 85], [358, 70], [410, 103], [472, 46]]
          c.beginPath()
          for (const [u, v] of chain) c.lineTo(u, v * y / 390)
          stroke(white, 0.36, 1)
          for (const [u, v] of chain) {
            const z = v * y / 390
            mist(u, z, 25, cream, 0.52)
            ellipse(u, z, 3, 3, cream, 1)
            ring(u, z, 7, white, 0.64)
          }
        }
        for (let i = 0; i < 8; i++) {
          const u = between(25, 850),
            v = between(33, y * 0.67),
            r = between(62, 284)
          if (u > 480 && u < 800 && v > y - 186) continue
          const g = c.createLinearGradient(u, v, u + r, v - r * 0.48)
          g.addColorStop(0, white)
          g.addColorStop(1, white + '00')
          line(u, v, r, -r * 0.48, g, 0.18, 7)
          line(u, v, r, -r * 0.48, g, 0.96, 1.9)
          mist(u, v, 17, cream, 0.94)
        }
        for (let j = 0; j < 3; j++) {
          const b = y - 14 + 49 * j
          c.beginPath()
          for (let u = 0; u <= w; u += 4)
            c.lineTo(u, b + 37 * cos(u / 114 + j * 2) + 22 * cos(u / 47) + 10 * sin(u / 15 + j) + rand() * 5)
          c.lineTo(w, h)
          c.lineTo(0, h)
          fill(gradient(b - 61, b + 76, [lilac, blue, ink][j], j === 2 ? ink : dusk), 0.98)
        }
        c.save()
        c.translate(x, y)
        const metal = tone('#71a6c8', '#315277')
        const dome = c.createRadialGradient(-57, -65, 0, 0, 0, 103)
        dome.addColorStop(0, white)
        dome.addColorStop(0.64, metal)
        dome.addColorStop(1, ink)
        ellipse(0, 0, 96, 96, dome, 1)
        c.save()
        c.clip()
        for (let j = -4; j <= 4; j++) {
          c.beginPath()
          c.moveTo(j * 22, 0)
          c.quadraticCurveTo(j * 22, -76, j * 7, -95)
          stroke(ink, 0.38, 1.5)
        }
        line(-46, -98, 52, 112, ink, 1, 29)
        line(-60, -92, 52, 112, white, 0.95, 2)
        c.restore()
        c.save()
        c.translate(-26, -60)
        c.rotate(0.63)
        const barrel = gradient(-11, 12, cream, metal, ink)
        shape(barrel, 1, -139, -11, 2, -11, 2, 12, -139, 12)
        for (const u of [-133, -122, -83, -34]) line(u, -15, 0, 30, ink, 1, 7)
        line(-140, -21, 0, 42, cream, 1, 9)
        ellipse(-144, 0, 5, 19, blue, 1)
        ellipse(-146, -4, 2.3, 9, white, 0.86)
        line(-121, -7, 78, 0, white, 0.58, 1.8)
        line(-72, -13, 0, -10, ink, 1, 4)
        line(-92, -22, 30, 0, metal, 1, 6)
        c.restore()
        shape(gradient(0, 131, ink, blue, ink), 1, -99, 0, 99, 0, 99, 138, -99, 138)
        for (let i = -5; i <= 5; i++) {
          const u = i * 17
          line(u, 34, 0, 39, cream, 0.15, 12)
          line(u, 35, 0, 37, i % 3 ? gold : sky, 0.9, 8)
          line(u - 5, 49, 10, 0, ink, 0.85, 2)
        }
        for (const b of [0, 15, 87]) {
          line(-110, b, 220, 0, ink, 1, 12)
          line(-110, b - 6, 220, 0, white, 0.95, 2)
        }
        for (let i = -7; i <= 7; i++) line(i * 15, -17, 0, 16, ink, 1, 2)
        line(-106, -17, 212, 0, ink, 1, 2)
        c.restore()
        for (let i = -4; i <= 4; i++) line(x + 21 * i, y + 93, 0, 34, ink, 0.35, 1.6)
        line(x - 24, y + 94, 0, 45, ink, 1, 28)
        line(x - 24, y + 96, 0, 40, gold, 0.94, 20)
        line(x - 24, y + 96, 0, 40, ink, 0.88, 2)
        // A road snakes down the foreground hillside.
        ridge(y + 125, 23, gradient(y + 95, h, ink, blue, ink), 2)
        const road = (v: number) => 658 - 270 * sin(v * 4.9) - 100 * v
        const roadStart = y + 124
        const roadY = (t: number) => roadStart + t * (h - roadStart)
        for (let j = 0; j < (h - y - 145) * 0.28; j++) {
          const t = rand(), side = j % 2 ? 1 : -1
          const x = road(t) + side * between(56, 615), v = roadY(t)
          const size = between(17, 84) * (0.4 + t)
          if (v - size < roadStart || [0.25, 0.5, 0.75, 1].some(part =>
            Math.abs(x - road(t - part * size / (h - roadStart))) < size * 0.33 + 13)) continue
          ellipse(x, v, size * 0.42, size * 0.05, ink, 0.36)
          for (let k = 0; k < 3; k++) {
            const b = v - k * size * 0.21, r = size * (0.29 - k * 0.055)
            shape(ink, 0.76, x - r, b, x, b - size * 0.62, x + r, b)
            line(x - r, b, r, -size * 0.62, lilac, 0.38, 1)
          }
        }
        c.beginPath()
        for (let j = 0; j <= 216; j++) c.lineTo(road(j / 216), roadY(j / 216))
        stroke(ink, 0.58, 20)
        stroke(lilac, 0.45, 16)
        stroke(ink, 0.62, 12)
        c.setLineDash([6, 6])
        stroke(gold, 0.82, 1.8)
        c.setLineDash([])
        for (let j = 1; j < 18; j++) {
          const t = j / 18
          const dx = -1323 * cos(t * 4.9) - 100, dy = h - roadStart
          const offset = 10 / Math.hypot(dx, dy)
          const u = road(t) + dy * offset, v = roadY(t) - dx * offset
          line(u, v, 0, -9, ink, 0.84, 2)
          mist(u, v - 9, 14, gold, 0.78)
          ellipse(u, v - 9, 2.4, 2.4, cream, 1)
        }
        break
      }
      case 33: {
        const y = max(147, depth - 216),
          roof = tone('#554064', '#1c1932'),
          vermilion = tone('#ba4d45', '#772f46')
        const peach = tone('#ffe6bd', '#c27770')
        wash(tone('#df8191', '#402954'), peach, lilac)
        moon(304, center * 0.66, 107, cream)
        for (let i = 0; i < 26; i++) {
          const u = rand() * w,
            v = rand() * depth
          ellipse(u, v, between(23, 174), between(1, 6), cream, 0.24)
        }
        birds(79, center * 0.44)
        for (let i = 0; i < 5; i++) {
          const b = depth - 72 + i * 44
          c.beginPath()
          for (let u = 0; u <= w; u += 5)
            c.lineTo(u, b + 58 * cos(u / 159 + i * 2) + 24 * sin(u / 52 + i) + 7 * cos(u / 18) + rand() * 4)
          c.lineTo(w, h)
          c.lineTo(0, h)
          fill(gradient(b - 65, b + 85, i < 2 ? lilac : roof, peach), 0.87)
        }
        c.save()
        c.translate(696, y)
        line(0, -110, 0, 80, roof, 1, 5)
        for (let i = 0; i < 8; i++) ellipse(0, -95 + i * 6, 4 + i, 2.6, gold, 0.96)
        for (let j = 0; j < 5; j++) {
          const b = j * 61,
            r = 70 + 12 * j
          shape(vermilion, 1, -r * 0.5, b, r * 0.5, b, r * 0.5, b + 73, -r * 0.5, b + 73)
          for (let i = -2; i <= 2; i++) {
            const u = i * r * 0.18
            line(u, b + 12, 0, 36, cream, 0.97, r * 0.13)
            line(u, b + 12, 0, 36, roof, 0.69, 1.8)
            for (const z of [21, 32, 42]) line(u - r * 0.08, b + z, r * 0.16, 0, roof, 0.69, 2)
          }
          line(-r * 0.67, b + 45, r * 1.34, 0, roof, 1, 8)
          for (let i = -6; i <= 6; i++) line(i * r * 0.1, b + 31, 0, 14, vermilion, 1, 3)
          line(-r * 0.65, b + 32, r * 1.3, 0, gold, 0.93, 2)
          c.beginPath()
          c.moveTo(-r, b - 13)
          c.quadraticCurveTo(-r * 0.6, b + 6, 0, b - 49)
          c.quadraticCurveTo(r * 0.6, b + 6, r, b - 13)
          c.quadraticCurveTo(0, b + 26, -r, b - 13)
          fill(roof, 1)
          c.save()
          c.clip()
          if (!preview) {
            fill(gradient(b - 49, b + 7, peach, roof, ink), 0.66)
            for (let i = -10; i <= 10; i++) {
              const u = i / 10
              c.beginPath()
              c.moveTo(0, b - 49)
              c.quadraticCurveTo(u * r * 0.48, b - 11, u * r, b + 6.5 - 19.5 * u * u)
              stroke(peach, 0.44, 1.2)
            }
          } else {
            for (let i = -12; i <= 12; i++) line(i * r * 0.035, b - 35, i * r * 0.056, 44, cream, 0.28, 1.6)
          }
          c.restore()
          c.beginPath()
          c.moveTo(-r, b - 13)
          c.quadraticCurveTo(0, b + 26, r, b - 13)
          stroke(gold, 0.91, 2.4)
          for (const side of [-1, 1]) {
            line(side * (r - 7), b - 10, 0, 12, roof, 1, 1.8)
            ellipse(side * (r - 7), b + 4, 3, 5, gold, 1)
            line(side * r * 0.59, b - 1, 0, 12, roof, 0.95, 1.6)
            ellipse(side * r * 0.59, b + 19, 6, 10, coral, 0.98)
            mist(side * r * 0.59, b + 19, 15, gold, 0.57)
            if (!preview) {
              const u = side * r * 0.59
              ellipse(u, b + 19, 2.8, 8, cream, 0.66)
              line(u - 3, b + 28, 6, 0, roof, 1, 2)
              line(u, b + 29, 0, 7, coral, 1, 2)
            }
          }
        }
        c.restore()
        const lake = y + 335
        for (let i = 0; i < 4; i++) {
          const r = 73 + i * 9
          line(696 - r, y + 313 + 6 * i, 2 * r, 0, roof, 1, 7)
          line(696 - r, y + 310 + 6 * i, 2 * r, 0, peach, 0.65, 1.5)
        }
        shape(gradient(lake, h, peach, lilac, roof), 1, 0, lake, w, lake, w, h, 0, h)
        water(lake, 305, lilac, cream)
        for (let k = 0; k < 126; k++) {
          const t = k / 126, r = (1 - t * 0.58) * (55 + 54 * (1 - (t * 5) % 1))
          const x = 696 + sin(k * 1.7) * 8
          const y = lake + t * min(284, h - lake)
          line(x - r, y, r * 2, 0, roof, (1 - t) * 0.31, 2)
          if (k % 3) line(x - 45 + (k % 5) * 21, y, 12, 0, gold, (1 - t) * 0.71, 2)
        }
        for (let j = 0; j < 4; j++) {
          const b = lake + 32 + j * (h - lake) * 0.24,
            edge = j % 2 ? 0 : w,
            side = j % 2 ? 1 : -1
          const reach = between(345, 545)
          c.beginPath()
          const shore = (t: number) => b + (1 - t) * (7 * sin(t * 18 + j) + 3 * cos(t * 37))
          for (let i = 0; i <= 84; i++) {
            const t = i / 84
            c.lineTo(edge + side * reach * t, shore(t) - (106 + 9 * sin(t * 41)) * (1 - t))
          }
          for (let i = 84; i >= 0; i--) {
            const t = i / 84
            c.lineTo(edge + side * reach * t, shore(t) + 18 * (1 - t))
          }
          fill(gradient(b - 86, b + 13, roof, ink), 1)
          for (let i = 0; i < 62; i++) {
            const t = i / 62
            const u = edge + side * reach * t, v = shore(t) + 18 * (1 - t)
            line(u, v + i % 7, side * (8 + 12 * sin(i)), 0, peach, 0.52, 1.4)
            line(u, v + 12 + 10 * cos(i), side * 17, 0, roof, 0.34, 2)
          }
          for (let i = 0; i < 15; i++) {
            const x = rand() * reach * 0.77,
              u = edge + side * x,
              v = shore(x / reach) - 74 * (1 - x / reach),
              r = between(30, 84)
            line(u, v, 0, -r, roof, 1, 3)
            for (let k = 0; k < 5; k++) {
              const dx = 0.12 * r * sin(k * 4)
              const height = v - r + k * r * 0.17
              const half = r * (0.17 + k * 0.045)
              ellipse(u + dx, height, half, r * 0.116, roof, 1)
              for (let n = -2; n <= 2; n++)
                ellipse(u + dx + n * half * 0.42, height - (k + n + 2) % 3 * 2, half * 0.36, r * 0.09, roof, 1)

            }
          }
        }
        break
      }
      case 34: {
        const amber = tone('#d48659', '#aa5945'),
          violet = tone('#594796', '#272141')
        wash(tone('#49468d', '#080d20'), tone('#b283b9', '#271f4e'), ink)
        for (let j = 0; j < 31 * area; j++) {
          const y = rand() * h,
            x = 230 + 270 * sin(y / 402) + between(-95, 95)
          mist(x, y, between(57, 251), j % 3 ? lilac : coral, 0.24)
        }
        stars(h)
        if (h > 880) {
          const x = 390,
            y = h * 0.89,
            r = min(580, h * 0.22)
          ellipse(x, y + r * 0.64, r, r, gradient(y - r * 0.36, y + r * 0.48, sky, violet, ink), 1)
          ring(x, y + r * 0.64, r, white, 0.78, 2)
        }
        // A narrow dust lane, well behind the ring plane.
        for (let i = 0; i < 370 * area; i++) {
          const u = rand() * w, v = 0.67 * h - u * 0.48 + (rand() + rand() - 1) * 116
          ellipse(u, v, 0.85, 0.85, cream, 0.43)
        }
        c.translate(530, center)
        c.rotate(-0.34)
        if (!preview) {
          const rim = c.createRadialGradient(0, 0, 164, 0, 0, 217)
          rim.addColorStop(0, cream)
          rim.addColorStop(0.22, lilac + '55')
          rim.addColorStop(1, lilac + '00')
          ellipse(0, 0, 217, 217, rim, 0.58)
        }
        const rings = Array.from({ length: 108 }, (_, i) => ({
          r: 187 + i * 2.02,
          a: between(0.35, 0.95),
          color: i < 22 ? lilac : i < 65 ? cream : i % 3 ? gold : white,
        }))
        for (const front of [false, true]) {
          for (const band of rings) {
            if ((band.r > 317 && band.r < 332) || (band.r > 373 && band.r < 377)) continue
            c.beginPath()
            c.ellipse(0, 0, band.r, band.r * 0.226, 0, front ? 0 : PI, front ? PI : tau)
            stroke(band.color, band.a * (band.r < 221 ? 0.4 : 1), band.r < 221 ? 1.2 : 2.2)
            if (front && band.r > 221 && c.canvas.width >= 400 && Math.round(band.r / 2) % 3 === 0) {
              stroke(amber, 0.36, 0.72)
            }
          }
          if (front) break
          // Southern cloud belts curve toward the limb and disappear into the terminator.
          const r = 165
          ellipse(0, 0, r, r, gradient(-r, r, sky, cream, gold, amber, lilac, ink), 1)
          c.save()
          c.clip()
          for (let i = 0; i < 82; i++) {
            const b = between(-r, r)
            c.beginPath()
            for (let u = -r; u <= r; u += c.canvas.width >= 400 ? 2 : 5) {
              const curve = Math.sqrt(max(0, r * r - u * u - b * b)) * 0.214
              c.lineTo(u, b + curve + 1.5 * sin(u / 21 + b) + sin(u / 8 + b))
            }
            stroke([cream, amber, white, ink][i % 4], between(0.08, 0.42), between(0.45, 6))
          }
          if (c.canvas.width >= 400) {
            for (let j = 0; j < 105; j++) {
              const v = -137 + j * 2.56
              c.beginPath()
              for (let u = -r; u <= r; u += 3) {
                const bend = Math.sqrt(max(0, r * r - u * u)) * 0.15
                c.lineTo(u, v + bend + 1.9 * sin(u / 24 + v / 13) + sin(u / 5 + v / 9))
              }
              stroke(j % 3 ? cream : ink, 0.18, 0.7)
            }
          }
          for (let i = 0; i < 8; i++)
            ellipse(-58, 6, 35 - 4 * i, 12 - i * 1.4, i % 2 ? cream : coral, 0.36, -0.05)
          c.beginPath()
          c.ellipse(0, 11, 301, 301 * 0.226, 0, 0, PI)
          stroke(ink, 0.42, 16)
          if (!preview) {
            for (const band of [235, 247, 337, 344, 378]) {
              c.beginPath()
              c.ellipse(0, 11, band, band * 0.226, 0, 0, PI)
              stroke(ink, 0.4, 1.6)
            }
            c.beginPath()
            c.arc(0, 0, r - 3, PI, PI * 1.62)
            stroke(cream, 0.67, 4)
          }
          const shade = c.createRadialGradient(-97, -94, 5, -75, -105, 280)
          shade.addColorStop(0, white + '44')
          shade.addColorStop(0.51, ink + '00')
          shade.addColorStop(0.88, ink + 'd8')
          shade.addColorStop(1, ink)
          shape(shade, 1, -r, -r, r, -r, r, r, -r, r)
          c.restore()
          ring(0, 0, r, cream, 0.62, 2)
        }
        for (const [x, y, r] of [
          [-255, -196, 28],
          [243, 209, 40],
          [-328, 154, 13],
        ]) {
          const g = c.createRadialGradient(x - r * 0.6, y - r * 0.5, 1, x, y, r)
          g.addColorStop(0, cream)
          g.addColorStop(0.57, sky)
          g.addColorStop(1, ink)
          ellipse(x, y, r, r, g, 1)
          c.save()
          c.clip()
          for (let j = 0; j < 11; j++) {
            const a = j * 2.4, radius = r * Math.sqrt(j / 12)
            const u = x + radius * cos(a), v = y + radius * sin(a), size = r * (0.05 + j % 3 * 0.046)
            ellipse(u, v, size, size * 0.8, ink, 0.19)
            c.beginPath()
            c.arc(u, v, size, 0.1, PI * 0.8)
            stroke(cream, 0.36, 0.75)
          }
          c.restore()
          ring(x, y, r, white, 0.65, 1)
        }
        break
      }
      case 35: {
        // Overhanging racemes, seen through the shadows of a wisteria trellis.
        const violet = tone('#654790', '#281543'),
          mauve = tone('#b689de', '#744695')
        const bloom = tone('#fff1fc', '#d3bdee'),
          leaf = tone('#699765', '#1f5258')
        wash(tone('#75bbbe', '#0b2036'), tone('#e8f7ec', '#2a4563'), tone('#c7b4e9', '#251b44'))
        const pool = h * 0.68
        mist(620, depth, 460, cream, 0.68)
        for (let j = 0; j < 3; j++) {
          ridge(pool - 44 + j * 34, 45, gradient(pool - 160, pool + 20, teal, lilac), j * 1.74)
          mist(560, pool, 370, bloom, 0.26)
        }
        water(pool + 36, 590, teal, cream)
        // A stone moon bridge anchors the distant shore between the hanging clusters.
        const level = pool + 41
        for (let j = 0; j < 2; j++) {
          c.save()
          c.translate(512, level)
          c.scale(1, j ? -0.56 : 1)
          const opacity = j ? 0.21 : 0.72
          c.beginPath()
          c.ellipse(0, 0, 218, 94, 0, PI, tau)
          c.ellipse(0, 0, 157, 72, 0, tau, PI, true)
          fill(gradient(-94, 0, mauve, violet, ink), opacity)
          for (let k = 1; k < 24; k++) {
            const a = PI + k * PI / 24
            line(157 * cos(a), 72 * sin(a), 61 * cos(a), 22 * sin(a), bloom, opacity * 0.48, 1.4)
          }
          c.beginPath()
          c.ellipse(0, 0, 218, 94, 0, PI, tau)
          stroke(bloom, opacity, 4)
          for (let i = 0; i < 15; i++) {
            const a = PI + (i * PI) / 14
            line(218 * cos(a), 94 * sin(a), 0, -15, violet, opacity, 3)
            ellipse(218 * cos(a), 94 * sin(a) - 15, 3, 3, cream, opacity)
          }
          c.beginPath()
          c.ellipse(0, -14, 218, 94, 0, PI, tau)
          stroke(violet, opacity, 2)
          if (!preview) {
            for (const side of [-1, 1]) {
              const u = side * 218 * cos(PI * 2 / 7), v = -94 * sin(PI * 2 / 7)
              line(u, v, 0, -34, violet, opacity, 3)
              mist(u, v - 41, 31, cream, opacity)
              ellipse(u, v - 41, 6, 9, cream, opacity)
              shape(violet, opacity, u - 10, v - 48, u, v - 55, u + 10, v - 48)
            }
          }
          c.restore()
        }
        for (const side of [-1, 1]) {
          const x = 512 + side * 190
          const edge = side < 0 ? 0 : w
          shape(gradient(level - 75, level + 18, leaf, pine), 0.91,
            x, level + 4, x + side * 19, level - 32, edge, level - 84, edge, level + 13)
          for (let j = 0; j < 17; j++) {
            const u = x + side * (22 + j * 17)
            ellipse(u, level - 24 - j * 3, between(18, 39), between(12, 29), j % 3 ? leaf : pine, 0.89)
          }
          for (let j = 0; j < 9; j++) line(x, level + j * 5, side * (42 + j * 7), 0, pine, 0.48 - j * 0.05, 2)
        }
        for (let j = 0; j < 38; j++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(10, 44)
          mist(x, y, r * 2, white, 0.24)
          ellipse(x, y, r, r, white, 0.16)
        }
        const lobes = new Path2D(
          'M0 0 C-4 -9 -18 -8 -15 4 Q-14 10 -3 13 Q0 18 3 13 Q14 10 15 4 C18 -8 4 -9 0 0',
        )
        const petal = gradient(-6, 17, bloom, mauve, violet)
        const vein = tone('#dfebb3', '#a4c4ad')
        for (let layer = 0; layer < 2; layer++) {
          const count = layer ? 11 : 20
          for (let j = 0; j < count; j++) {
            const x = ((j + rand()) * w) / count
            const len =
              (layer ? between(245, 480) : between(140, 308)) *
              (1 - 0.48 * sin((x * PI) / w) ** 4) *
              min(1.65, h / 645)
            const drift = between(-45, 45),
              steps = layer ? 34 : 21
            c.beginPath()
            c.moveTo(x, 0)
            c.quadraticCurveTo(x + drift * 0.25, len * 0.5, x + drift, len)
            stroke(pine, 0.5, 1.6)
            for (let k = steps; k > 0; k--) {
              const t = k / steps,
                side = k % 2 ? 1 : -1
              const scale = (layer ? 1.4 : 0.91) * (1 - t * 0.73) * between(0.78, 1.14)
              const stem = x + drift * t * (0.5 + 0.5 * t)
              const sx = stem + side * scale * between(6, 19)
              line(stem, len * t - 2, sx - stem, 4, pine, layer ? 0.68 : 0.32, scale * 1.6)
              c.save()
              c.translate(sx, len * t)
              c.scale(scale, scale)
              c.rotate(-side * between(0.12, 0.83))
              c.globalAlpha = layer ? 0.97 : 0.54
              c.fillStyle = petal
              c.fill(lobes)
              if (layer && c.canvas.width >= 400) {
                c.strokeStyle = bloom
                c.lineWidth = 0.6
                c.globalAlpha = 0.68
                c.stroke(lobes)
                for (const dir of [-1, 1]) line(dir * 3, 8, dir * 8, -10, bloom, 0.58, 0.8)
              }
              ellipse(0, 9, 7, 6, violet, 0.57)
              ellipse(-2, 11, 4, 7, bloom, 0.85, -0.39)
              ellipse(2, 11, 4, 7, lilac, 0.95, 0.39)
              ellipse(0, 5, 2.5, 1.6, cream, 0.88)
              c.restore()
            }
          }
          for (let j = 0; j < 9; j++) {
            c.save()
            c.translate(120 * j + between(-34, 42), -10)
            c.rotate(between(-1.24, 1.24))
            const len = between(85, 195)
            line(0, 0, 0, len, pine, 0.82, 2)
            for (let i = 0; i < 8; i++) {
              const y = (i * len) / 9,
                s = i % 2 ? -1 : 1,
                l = (60 - i * 3) * s
              c.beginPath()
              c.moveTo(0, y)
              c.quadraticCurveTo(l * 0.68, y - 5, l, y + 32)
              c.quadraticCurveTo(l * 0.48, y + 44, 0, y)
              fill(gradient(y, y + 34, pine, leaf, vein), layer ? 0.92 : 0.6)
              line(0, y, l, 32, vein, 0.47, 1)
              for (let k = 1; k <= 4; k++) {
                const t = k * 0.15
                line(l * t, y + 32 * t, l * 0.22, -2, vein, 0.5, 0.7)
                line(l * t, y + 32 * t, l * 0.054, 11, vein, 0.45, 0.7)
              }
            }
            c.restore()
          }
        }
        for (let i = 0; i < 52 * area; i++) {
          const x = rand() * w,
            y = rand() * h
          ellipse(x, y, between(2, 6), between(7, 13), i % 3 ? bloom : mauve, 0.78, rand() * PI)
          if (y > pool + 50) {
            ellipse(x, y + 13, 15, 1, violet, 0.29)
            if (!preview && i % 3 === 0) {
              c.beginPath()
              c.ellipse(x, y + 11, 24, 4, 0, 0, tau)
              c.moveTo(x + 37, y + 11)
              c.ellipse(x, y + 11, 37, 6, 0, 0, PI)
              stroke(bloom, 0.54, 1.4)
            }
          }
        }
        break
      }
      case 36: {
        // Terraced brass crowns and a bridge over a mirrored boulevard.
        const copper = tone('#bc5c51', '#8c434e'),
          brass = tone('#ffd78a', '#f3a855')
        const dusk = tone('#df8370', '#593654'),
          far = tone('#a66b7c', '#352744')
        const quay = min(h * 0.82, 636)
        wash(tone('#f8b577', '#161c44'), dusk, ink)
        const sun = quay * 0.46
        for (let j = 0; j < 44; j++) {
          const a = (j * tau) / 44
          shape(
            cream,
            0.13,
            500,
            sun,
            500 + 1320 * cos(a),
            sun + 1320 * sin(a),
            500 + 1320 * cos(a + 0.058),
            sun + 1320 * sin(a + 0.058),
          )
        }
        moon(500, sun, 116, brass)
        for (const r of [128, 136, 166]) ring(500, sun, r, cream, 0.65, r === 136 ? 3 : 1)
        if (!preview) {
          c.save()
          c.translate(500, sun)
          for (let j = 0; j < 48; j++) {
            c.rotate(tau / 48)
            line(0, -136, 0, -30, cream, 0.64, 1.2)
            if (j % 3 === 0) {
              shape(brass, 0.95, 0, -193, 6, -166, 0, -142, -6, -166)
              line(0, -148, 0, -36, cream, 0.93, 2)
            } else ellipse(0, -166, 2, 2, cream, 0.92)
          }
          c.restore()
        }
        if (dark) stars(sun)
        for (let j = 0; j < 24; j++) {
          const y = between(sun * 0.45, quay * 0.7)
          line(rand() * w, y, between(-305, 205), 0, cream, 0.22, between(1, 6))
        }
        for (let k = 0; k < 3; k++) {
          const pitch = [39, 79, 125][k]
          for (let j = 0; j < w / pitch + 1; j++) {
            const x = j * pitch + between(-12, 12)
            const r = pitch * between(0.38, 0.63),
              s = Math.abs(x - 500) / 500
            const y =
              quay * (0.69 + k * 0.061 - s * between(0.21, 0.58)) - (k === 2 && (j === 1 || j === 7) ? 123 : 0)
            const side = x < 500 ? 1 : -1
            const body = [far, tone('#3d6375', '#142337'), ink][k]
            const roof = max(1.72 * r + 8, y)
            const top = roof - r * 0.72
            line(x, top, 0, -r, body, 1, 3)
            ellipse(x, top - r, 2.5, 2.5, cream, 1)
            for (let b = 0; b < 4; b++) {
              const dx = r * (0.37 + 0.21 * b),
                u = top + b * r * 0.26
              shape(body, 1, x - dx, u, x + dx, u, x + dx, quay, x - dx, quay)
              line(x - dx, u, 2 * dx, 0, brass, 0.9, 2)
              line(x + side * dx, u, 0, quay - u, gold, 0.65, 1.6)
            }
            if (!k) continue
            const windowColor = dark ? brass : cream
            shape(
              copper,
              0.35,
              x + side * r * 0.36,
              roof,
              x + side * r,
              roof,
              x + side * r,
              quay,
              x + side * r * 0.36,
              quay,
            )
            for (let i = -3; i <= 3; i++) {
              const xx = x + i * r * 0.228
              line(xx, roof + 10, 0, quay - roof - 10, brass, 0.4, 1.3)
              for (let u = roof + 30 + Math.abs(i) * 7; u < quay - 9; u += 16)
                line(xx + 3, u, 0, 8, windowColor, rand() > 0.43 ? 0.84 : 0.17, k === 2 ? 5 : 3)
              line(x, top + 6, i * r * 0.23, r * 0.65 + Math.abs(i) * 7, brass, 0.83, 2)
            }
          }
        }
        shape(gradient(quay, h, teal, ink), 0.92, 0, quay, w, quay, w, h, 0, h)
        water(quay, 500, teal, brass)
        for (let j = 0; j < 19; j++) {
          const x = j * 56
          for (let i = 0; i < 40 * area; i++) {
            const t = rand(),
              len = between(2, 34)
            line(
              x + between(-18, 18) - len * 0.5,
              quay + t * (h - quay),
              len,
              0,
              j % 3 ? gold : sky,
              (1 - t) * 0.72,
              between(1, 5),
            )
          }
        }
        const bridge = quay * 0.9
        const span = w / 5
        for (let j = 0; j < 5; j++) {
          const x = j * span
          c.beginPath()
          c.moveTo(x, bridge)
          c.lineTo(x + span, bridge)
          c.lineTo(x + span, bridge + 86)
          c.bezierCurveTo(x + span - 17, bridge - 13, x + 17, bridge - 13, x, bridge + 86)
          fill(ink, 1)
          stroke(brass, 0.89, 2)
          for (let i = 0; i < 8; i++) line(x + i * 25, bridge, 0, -9, ink, 1, 2)
          line(x, bridge - 9, span, 0, ink, 1, 3)
          line(x, bridge + 1, 0, 84, ink, 1, 16)
          line(x, bridge + 8, 0, 67, brass, 0.67, 3)
          ellipse(x, bridge + 86, 21, 4, ink, 0.72)
          line(x, bridge, 0, -44, ink, 1, 6)
          line(x, bridge, 0, -44, brass, 0.95, 2)
          for (const side of [-1, 1]) {
            line(x, bridge - 12, side * 16, -15, brass, 0.9, 1.5)
            line(x + side * 16, bridge - 27, 0, -6, ink, 1, 2)
            ellipse(x + side * 16, bridge - 35, 3.5, 5, cream, 1)
          }
          for (let j = 1; j < 24; j++) {
            const t = j / 24, v = 1 - t
            const u = span * t ** 3 + 3 * v * t * (17 * v + (span - 17) * t)
            const rise = 86 - 297 * t * v
            line(x + u, bridge + rise, (span / 2 - u) * 0.11, -6, brass, 0.76, 1.2)
          }
          moon(x, bridge - 44, 6, cream)
        }
        break
      }
      case 37: {
        // Chambered shell. The outer and inner walls share one logarithmic spiral.
        const pearl = tone('#ffefce', '#eed5c9'),
          amber = tone('#d2724e', '#9a4154')
        const aqua = tone('#77ced3', '#348294')
        wash(tone('#f7e6be', '#2b1d39'), tone('#ed9d7c', '#61314d'), teal)
        for (let i = 0; i < 66 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(2, 17)
          mist(x, y, r * 2, pearl, 0.33)
          ring(x, y, r, cream, 0.4)
        }
        if (h > 940) {
          for (let i = 0; i < 90; i++) {
            const x = between(-88, 1088), y = between(830, h), r = between(19, 141)
            c.beginPath()
            c.ellipse(x, y, r, r * 0.32, -0.3, 0, tau)
            stroke(i % 3 ? aqua : pearl, 0.32, between(1, 4))
          }
        }
        c.translate(430, center + max(0, h - 1000) * 0.16)
        const radius = (a: number) => 7 * Math.exp(a * 0.175)
        const wall = (a: number, t: number) => {
          const r = radius(a - t * tau)
          const angle = a + sin(t * PI) * 0.32
          return [r * cos(angle), r * sin(angle)]
        }
        // An integral number of chambers per turn makes inner and outer seams coincide.
        const step = tau / 26
        const fine = c.canvas.width >= 400
        for (let j = 0; j < 117; j++) {
          const a = j * step,
            b = a + step,
            r = radius(a),
            s = radius(b)
          const divisions = fine && s > 75 ? 48 : 14
          c.beginPath()
          for (let i = 0; i <= divisions; i++) {
            const [x, y] = wall(a, i / divisions)
            c.lineTo(x, y)
          }
          // Follow the spiral itself between partitions instead of a straight chord.
          for (let i = 1; i < 8; i++) {
            const [x, y] = wall(a + i * step / 8, 1)
            c.lineTo(x, y)
          }
          for (let i = divisions; i >= 0; i--) {
            const [x, y] = wall(b, i / divisions)
            c.lineTo(x, y)
          }
          for (let i = 1; i < 8; i++) {
            const [x, y] = wall(b - i * step / 8, 0)
            c.lineTo(x, y)
          }
          c.closePath()
          const g = c.createRadialGradient(0, 0, r * 0.33, 0, 0, s)
          const colors = [ink, amber, j % 3 ? coral : gold, pearl, aqua, pearl]
          for (const [i, col] of colors.entries()) g.addColorStop([0, 0.13, 0.49, 0.78, 0.92, 1][i], col)
          fill(g, 0.96)
          c.save()
          c.clip()
          if (!preview && r > 64) {
            // Mother-of-pearl crossbands follow the chamber wall rather than a concentric circle.
            for (const t of [0.11, 0.145, 0.51, 0.54, 0.76]) {
              c.beginPath()
              for (let i = 0; i <= 10; i++) {
                const [x, y] = wall(a + step * i / 10, t + sin(i * 0.6 + j) * 0.007)
                c.lineTo(x, y)
              }
              stroke(t < 0.5 ? white : pearl, 0.48, r * 0.004)
            }
          }
          for (let k = 1; k < 7; k++) {
            c.beginPath()
            for (let i = 0; i <= divisions; i++) {
              const [x, y] = wall(a + step * k / 7, i / divisions)
              c.lineTo(x, y)
            }
            stroke(k % 2 ? ink : cream, k === 1 ? 0.36 : 0.17, r * (k === 1 ? 0.022 : 0.006))
          }
          for (let k = 0; k < 6; k++) {
            const [x, y] = wall(a + rand() * 0.22, rand() * 0.89)
            ellipse(x, y, s * 0.004, s * 0.004, cream, 0.64)
          }
          c.restore()
          c.beginPath()
          for (let i = 0; i <= divisions; i++) {
            const [x, y] = wall(a, i / divisions)
            c.lineTo(x, y)
          }
          stroke(pearl, 0.98, max(0.68, s * 0.009))
          stroke(white, 0.86, max(0.42, s * 0.002))
        }
        c.beginPath()
        for (let j = 0; j <= 117 * 4; j++) {
          const a = j * step / 4
          c.lineTo(radius(a) * cos(a), radius(a) * sin(a))
        }
        stroke(pearl, 0.89, 2)
        mist(0, 0, 32, cream, 0.74)
        break
      }
      case 38: {
        // A clearing in blue hour. Split the undergrowth into light and shadow planes.
        const moss = tone('#73a959', '#357452'),
          glow = tone('#fffda4', '#f9fa77')
        const bark = tone('#174746', '#0a1a28'),
          fog = tone('#bbf0c7', '#35938c')
        wash(tone('#278a86', '#081b36'), fog, teal, bark)
        const glade = min(h * 0.64, 690)
        mist(584, glade * 0.6, 467, glow, 0.47)
        for (let j = 0; j < 35; j++) {
          const x = rand() * w
          line(x, 0, between(-38, 38), glade, teal, 0.26, between(5, 22))
        }
        for (let j = 0; j < 16; j++) {
          const x = between(396, 848),
            l = between(28, 125)
          shape(
            gradient(0, glade, cream, cream + '00'),
            0.12,
            x,
            0,
            x + l,
            0,
            x + l - 280,
            glade,
            x - 448,
            glade,
          )
        }
        for (let j = 0; j < 3; j++) {
          const y = glade + j * 60
          ridge(y, 33, gradient(y - 60, h, j === 0 ? moss : pine, bark), j * 1.9)
        }
        for (let j = 0; j < 2; j++) {
          for (let k = 0; k < 8; k++) {
            const side = k % 2 ? 1 : -1
            const x = 500 + side * between(j ? 270 : 135, 565),
              r = between(14, 38) * (1 + j * 0.8)
            const y = glade + between(-24, 45) + j * 97
            const a = x + side * between(-65, 125)
            c.beginPath()
            c.moveTo(a - r * 0.7, -2)
            c.quadraticCurveTo(x - r * 0.55, y * 0.67, x - r, y - 55)
            c.quadraticCurveTo(x - r * 1.4, y - 14, x - r * 2.6, y + 11)
            c.lineTo(x + 2.7 * r, y + 7)
            c.bezierCurveTo(x + r, y - 46, x + r * 0.82, y * 0.54, a + r * 0.7, -2)
            const g = c.createLinearGradient(x - r * side, y, x + r * side, y)
            g.addColorStop(0, j ? pine : teal)
            g.addColorStop(0.53, bark)
            g.addColorStop(1, ink)
            fill(g, j ? 0.97 : 0.67)
            c.save()
            c.clip()
            for (let i = 0; i < 20; i++) {
              const v = rand() * y,
                z = x + between(-r, r)
              line(z, v, between(-6, 6), -between(23, 99), i % 3 ? pine : fog, 0.24, between(1, 4))
            }
            c.restore()
            for (let i = 0; i < 4; i++) {
              const yy = y * between(0.14, 0.59),
                xx = x + (a - x) * (1 - yy / y)
              const dx = between(72, 204) * -side
              c.beginPath()
              c.moveTo(xx, yy)
              c.quadraticCurveTo(xx + dx * 0.48, yy - 114, xx + dx, yy - 138)
              c.quadraticCurveTo(xx + dx * 0.5, yy - 98, xx, yy + r * 0.46)
              fill(bark, 0.87)
              for (let n = 0; n < 17; n++) {
                const u = xx + dx + between(-88, 88),
                  v = yy - 142 + between(-43, 12)
                ellipse(
                  u,
                  v,
                  between(16, 51),
                  between(9, 23),
                  [bark, pine, moss][n % 3],
                  0.69,
                  between(-0.52, 0.52),
                )
              }
            }
          }
        }
        // A narrow, widening ribbon of reflected light between banks of ferns.
        const stream = (t: number) => 536 + 128 * sin(t * 5) - 73 * t
        const bank = (t: number, side: number) => stream(t) + side * (34 + 217 * t + 9 * sin(21 * t))
        c.beginPath()
        for (const side of [-1, 1]) for (let i = 0; i <= 100; i++) {
          const t = side < 0 ? i / 100 : 1 - i / 100
          c.lineTo(bank(t, side), glade + t * (h - glade))
        }
        fill(gradient(glade, h, fog, teal, ink), 0.72)
        if (!preview) {
          c.save()
          c.clip()
          for (const side of [-1, 1]) {
            c.beginPath()
            for (let i = 0; i <= 100; i++) {
              const t = i / 100
              c.lineTo(bank(t, side), glade + t * (h - glade))
            }
            stroke(bark, 0.41, 48)
            stroke(moss, 0.52, 13)
            stroke(glow, 0.62, 3)
          }
          for (const t of [0.23, 0.48, 0.82]) {
            const x = stream(t) + 95 * t * sin(t * 13), y = glade + t * (h - glade)
            mist(x, y, 78 * t, glow, 0.44)
            for (let i = 1; i <= 3; i++) {
              c.beginPath()
              c.ellipse(x, y, 33 * t * i, 5 * t * i, 0, 0.23 * i, PI * 1.42)
              stroke(glow, 0.76 - i * 0.14, 1.5)
            }
          }
          c.restore()
        }
        for (let j = 0; j < 450 * area; j++) {
          const t = rand(),
            x = stream(t) + between(-1, 1) * (22 + t * 190)
          line(
            x,
            glade + t * (h - glade),
            between(4, 38),
            0,
            j % 9 ? fog : glow,
            between(0.05, 0.42),
            between(1, 4),
          )
        }
        for (let j = 0; j < 42 * area; j++) {
          const side = j % 2 ? 1 : -1
          c.save()
          const t = between(0.08, 1.03)
          c.translate(bank(t, side) + side * between(12, 213), glade + t * (h - glade))
          ellipse(0, 0, 39, 7, bark, 0.63)
          for (let i = 0; i < 4; i++) {
            const u = i * 10 - 17
            ellipse(u, -4, 12, 7 + 2 * sin(i * 2), gradient(-12, 0, pine, ink), 0.95)
            line(u - 7, -8, 8, -1, moss, 0.68, 1.7)
          }
          c.rotate(-side * between(0.22, 1.31))
          const len = between(44, 146)
          line(0, 0, 0, -len, moss, 0.94, 2.4)
          for (let k = 0; k < 10; k++) {
            const s = len * (1 - k * 0.075)
            for (const sign of [-1, 1])
              ellipse(
                s * 0.083 * sign,
                -len * (0.22 + 0.08 * k),
                s * 0.129,
                s * 0.029,
                j % 3 ? bark : moss,
                0.9,
                -0.6 * sign,
              )
          }
          c.restore()
        }
        for (let i = 0; i < 78 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(1, 4.6)
          mist(x, y, r * 8, glow, 0.51)
          ellipse(x, y, r, r, glow, 1)
          if (i % 6 === 0)
            for (const sign of [-1, 1])
              ellipse(x + sign * r, y - r * 1.2, r * 0.62, r * 1.42, cream, 0.74, sign * 0.78)
        }
        break
      }
      case 39: {
        // Snow-lit valley, timber chalets and a small clock tower.
        const blue = tone('#577fac', '#172c59'),
          snow = tone('#fffdfb', '#b8d9f4')
        const shade = tone('#acc6e2', '#516689'),
          wood = tone('#884049', '#411f39'),
          spruce = tone('#286784', '#0b1e3e')
        wash(tone('#659ed2', '#0d1637'), tone('#ffdaca', '#5e4974'), shade)
        const village = min(h * 0.56, 535)
        stars(village * 0.77)
        moon(692, village * 0.36, 55, cream)
        for (let k = 0; k < 2; k++)
          for (let i = -1; i < 5; i++) {
            const x = i * 302 + between(-75, 76),
              y = village * between(0.24, 0.58) + k * 91
            const r = between(162, 332),
              b = village + 129
            shape(k ? blue : shade, 1, x - r, b, x, y, x + r, b)
            for (let j = 0; j < 6; j++) {
              const dx = between(-0.9, 0.9),
                t = between(0.12, 0.81)
              shape(dx < 0 ? snow : ink, 0.39, x, y, x + dx * r * t, y + (b - y) * t, x + dx * r * 0.72, b)
            }
            shape(
              snow,
              0.84,
              x,
              y,
              x - 0.32 * r,
              y + (b - y) * 0.32,
              x - 21,
              y + 53,
              x - 14,
              y + 73,
              x + 8,
              y + 34,
              x + 0.24 * r,
              y + (b - y) * 0.24,
            )
          }
        function fir(x: number, y: number, r: number) {
          line(x, y, 0, -r * 0.79, ink, 0.9, r * 0.05)
          for (let j = 0; j < 6; j++) {
            const v = y - r + j * r * 0.136,
              a = r * (0.083 + j * 0.028)
            shape(spruce, 1, x, v, x - a, v + r * 0.25, x, v + r * 0.19, x + a, v + r * 0.25)
            shape(snow, 0.91, x, v, x - a * 0.91, v + r * 0.191, x, v + r * 0.125, x + a * 0.59, v + r * 0.16)
          }
        }
        function windowPane(x: number, y: number, r: number) {
          line(x, y - r * 0.7, 0, r * 1.4, wood, 1, r * 1.42)
          line(x, y - r * 0.59, 0, r * 1.18, cream, 1, r)
          line(x, y - r * 0.6, 0, r * 1.2, wood, 0.94, 1.6)
          line(x - r * 0.5, y, r, 0, wood, 0.94, 1.6)
          mist(x, y, r * 1.95, gold, 0.4)
        }
        const streets = max(4, Math.ceil((h - village) / 275))
        for (let k = 0; k < streets; k++) {
          const y = village - 32 + (k * (h - village)) / streets
          ridge(y, 34, gradient(y - 34, y + 153, snow, shade), k * 1.62)
          for (let j = 0; j < 19; j++) {
            const x = rand() * w
            fir(x, y + 43 + rand() * 46, between(32, 106) * (1 + k * 0.12))
          }
          if (k === 0) {
            const x = 411
            shape(cream, 1, x - 23, y - 126, x + 23, y - 126, x + 23, y + 62, x - 23, y + 62)
            shape(blue, 1, x, y - 225, x - 33, y - 121, x + 33, y - 121)
            line(x, y - 225, -33, 104, snow, 1, 5)
            line(x, y - 223, 0, -34, wood, 1, 3)
            ellipse(x, y - 231, 6, 6, gold, 1)
            ellipse(x, y - 94, 15, 15, ink, 1)
            ring(x, y - 94, 13, cream, 0.92, 1.5)
            line(x, y - 94, 0, -11, cream, 1, 2)
            line(x, y - 94, 7, 5, cream, 1, 2)
            for (let k = 0; k < 12; k++) {
              const a = k * PI / 6
              line(x + 12 * cos(a), y - 94 + 12 * sin(a), -2 * cos(a), -2 * sin(a), cream, 0.94, 1)
            }
            for (const side of [-1, 1]) line(x + side * 20, y - 118, 0, 164, wood, 0.45, 2)
            windowPane(x, y - 44, 15)
          }
          for (let i = 0; i < 4; i++) {
            const x = i * 280 + between(-21, 90) + (k % 2) * 69,
              r = between(32, 55) + k * 9,
              b = y + between(45, 87)
            const t = b - r
            const house = i % 2 ? wood : tone('#cf6551', '#753148')
            ellipse(x + r * 0.87, b + 4, r * 1.8, r * 0.19, blue, 0.39)
            shape(house, 1, x - r, b, x - r, t, x, t - r, x + r, t, x + r, b)
            shape(ink, 0.96, x + r, b, x + r, t, x + r * 2, t - r * 0.25, x + r * 2, b - r * 0.23)
            for (let u = 1; u < 8; u++) line(x - r, b - (r * u) / 8, r * 2, 0, ink, 0.29, 2)
            // A distinct sloping roof keeps the chimney visible against a snowy hillside.
            const slope = gradient(t - 1.24 * r, t, snow, shade, blue)
            shape(slope, 1, x, t - r, x + r, t, x + r * 2.18, t - r * 0.24, x + r * 1.18, t - r * 1.24)
            stroke(blue, 0.83, 1.8)
            for (let n = 1; n < 6; n++) {
              const u = n * 0.19
              line(x + u * r, t - r - u * r * 0.20, r, r, snow, 0.38, 1.1)
              line(x + u * r + r, t - u * r * 0.20, 0, (n % 3 + 1) * r * 0.054, snow, 0.93, 1.9)
            }
            line(x, t - r, r * 1.18, -r * 0.24, snow, 1, r * 0.09)
            line(x + r, t, r * 1.18, -r * 0.24, snow, 1, r * 0.09)
            const chimney = x + r * 1.32
            const flue = t - r * 1.64
            line(chimney, flue, 0, r * 0.96, house, 1, r * 0.28)
            line(chimney + r * 0.09, t - r * 0.68, 0, -r * 0.96, ink, 0.35, r * 0.09)
            line(chimney - r * 0.21, flue, r * 0.42, 0, snow, 1, r * 0.12)
            ellipse(chimney, t - r * 0.68, r * 0.18, r * 0.046, snow, 0.95, -0.2)
            for (let j = 1; j < 7; j++)
              mist(chimney + sin(j) * 6 + j * 6, t - r * 1.6 - j * 13, 13 + j * 3, white, 0.49 - j * 0.06)
            c.beginPath()
            c.moveTo(x - 1.15 * r, t + 0.15 * r)
            c.lineTo(x, t - r)
            c.lineTo(x + 1.15 * r, t + 0.15 * r)
            stroke(snow, 1, r * 0.21)
            if (!preview) {
              for (let n = -5; n <= 5; n++) {
                const u = x + n * r * 0.2, v = t + (Math.abs(n) * 0.2 - 0.8) * r
                if (n % 2 === 0) mist(u, v, r * 0.15, gold, 0.7)
                ellipse(u, v, r * 0.035, r * 0.048, n % 2 ? cream : gold, 1)
              }
            }
            for (const side of [-1, 1]) {
              windowPane(x + side * r * 0.61, t + r * 0.46, r * 0.31)
            }
            windowPane(x, t - r * 0.29, r * 0.26)
            line(x, b, 0, -r * 0.66, ink, 1, r * 0.41)
            line(x, b - r * 0.42, 0, -r * 0.15, gold, 0.9, r * 0.24)
            ellipse(x + r * 0.12, b - r * 0.26, 1.7, 1.7, cream, 1)
            windowPane(x + r * 1.56, t + r * 0.35, r * 0.3)
            ellipse(x + r * 0.44, b, r * 1.69, r * 0.095, snow, 0.93)
          }
        }
        ridge(h * 0.91, h * 0.036, gradient(h * 0.86, h, snow, shade), 0.5)
        fir(80, h * 0.97, 240)
        fir(947, h * 0.93, 296)
        for (let j = 0; j < 316 * area; j++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(0.6, 3.5)
          ellipse(x, y, r, r, snow, between(0.36, 0.94))
          if (j % 12 === 0) mist(x, y, r * 4, white, 0.45)
        }
        break
      }
    }
    return
  }
  if (style === 16) {
    // Folded snow faces above a succession of pine ridges.
    wash(tone('#98ceee', '#16253e'), tone('#fbe7d3', '#3a3b5d'), tone('#a0cdd2', '#0a172e'))
    const skyLine = min(h * 0.63, max(360, h * 0.27))
    const snow = tone('#fffbfb', '#94b2d5')
    if (dark) stars(skyLine)
    moon(724, skyLine * 0.38, 72 * unit, tone('#ffdba8', '#e6c28e'))
    for (let z = 0; z < 3; z++) {
      const ridge = skyLine * (0.93 + 0.11 * z)
      for (let j = -1; j < 4; j++) {
        const x = 105 + j * 350 + z * 68,
          top = ridge - min(380, skyLine) * between(0.38, 0.84)
        const depth = ridge - top
        c.save()
        c.translate(x, top)
        c.scale(depth / 230, depth / 230)
        c.beginPath()
        c.moveTo(-282, 230)
        for (const [x, y] of [
          [-146, 105],
          [-120, 101],
          [-75, 55],
          [-56, 52],
          [0, 0],
          [49, 59],
          [65, 55],
          [134, 132],
          [161, 142],
          [244, 230],
        ])
          c.lineTo(x, y)
        c.closePath()
        fill(gradient(0, 220, tone('#8fadd1', '#323d6c'), tone('#ecf2ef', '#15213b')), 1)
        c.clip()
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(22, 70)
        c.lineTo(-5, 98)
        c.lineTo(61, 210)
        c.lineTo(-290, 236)
        c.lineTo(-120, 0)
        fill(tone('#457399', '#050d20'), 0.46)
        for (let k = 0; k < 16; k++) {
          const side = k % 2 ? 1 : -1,
            start = between(0, 78)
          c.beginPath()
          c.moveTo(side * start, -9)
          c.lineTo(side * (start + between(5, 69)), between(78, 162))
          c.lineTo(side * (start + 44), 60)
          c.lineTo(side * (start + 73), -15)
          fill(snow, side > 0 ? 0.68 : 0.27)
        }
        // Broken snow cornices and shadowed scree follow the slope.
        if (!preview) {
          const ice = gradient(0, 175, tone('#ffdfa5', '#c9b9ed'), snow, snow + '00')
          for (const side of [-1, 1]) {
            c.beginPath()
            for (let k = 0; k < 12; k++) {
              const u = k * 13, v = u * 0.94 + sin(k * 1.8) * 7
              c.moveTo(side * u, v)
              c.lineTo(side * (u + 17), v + 11)
              c.lineTo(side * (u + 36), v + 75 + 28 * sin(k * 5))
              c.lineTo(side * (u + 10), v + 33)
            }
            fill(ice, side > 0 ? 0.85 : 0.36)
          }
        }
        for (let k = 0; k < 48; k++) {
          const u = between(-176, 176),
            v = Math.abs(u) * 0.87 + between(1, 95)
          const run = between(7, 44) * Math.sign(u)
          c.beginPath()
          c.moveTo(u, v)
          c.lineTo(u + run * 0.27, v + 15)
          c.lineTo(u + run, v + between(27, 78))
          c.lineTo(u + run * 0.18, v + 19)
          fill(k % 3 ? snow : tone('#355369', '#020c20'), between(0.22, 0.66))
        }
        c.restore()
      }
      c.save()
      c.translate(230 + 217 * z, ridge - 40)
      c.scale(1, 0.14)
      mist(0, 0, 675, snow, 0.42)
      c.restore()
    }
    const rows = max(2, Math.ceil((h - skyLine) / 190))
    for (let k = 0; k < rows; k++) {
      const y = skyLine * 1.04 + (k * (h - skyLine)) / rows
      const edge = (x: number) =>
        y + 48 * sin(0.006 * x + k * 2) + 15 * cos(0.011 * x - k) + 6 * sin(0.035 * x + k)
      const pine = tone('#477796', '#061726')
      c.beginPath()
      for (let x = 0; x <= w; x += 5) c.lineTo(x, edge(x))
      c.lineTo(w, h)
      c.lineTo(0, h)
      fill(gradient(y - 70, y + 185, pine, tone('#ccdee0', '#2d435b')), 0.94)
      if (c.canvas.width >= 400) {
        c.beginPath()
        for (let x = 0; x <= w + 3; x += 3) c.lineTo(x, edge(x) + 1.5)
        stroke(snow, 0.44, 2)
        // Two shallow layers of snow without doubling the tree count.
        for (let i = 1; i <= 2; i++) {
          c.beginPath()
          for (let x = 0; x <= w + 6; x += 6)
            c.lineTo(x, edge(x) + 44 * i + 21 * sin(x * 0.015 + k + i))
          c.lineTo(w, h)
          c.lineTo(0, h)
          fill(gradient(y, y + 168, snow, snow + '00'), 0.23)
        }
      }
      for (let x = 0; x < w; x += between(8, 23)) {
        const size = between(15, 60) * (1 + (0.65 * k) / rows),
          base = edge(x) + 10
        ellipse(x - size * 0.13, base, size * 0.32, size * 0.047, pine, 0.51, -0.08)
        c.beginPath()
        for (const side of [-1, 1]) {
          c.moveTo(x, base - size)
          for (let j = 1; j <= 9; j++) {
            const spread = size * side * between(0.012, 0.024) * j
            const bough = base - size * (0.84 - j * 0.094)
            c.lineTo(x + spread, bough)
            c.lineTo(x + spread * 0.37, bough - size * 0.046)
          }
          c.lineTo(x, base)
          c.closePath()
        }
        fill(pine, 0.97)
        if (size > 37) {
          for (let j = 2; j <= 8; j += 2)
            line(x, base - size * (0.9 - j * 0.094), size * j * 0.012, size * 0.06, snow, 0.62, 1.2)
        }
      }
    }
    for (let i = 0; i < area * 380; i++) {
      const r = between(0.5, 2.5)
      ellipse(rand() * w, rand() * h, r, r, snow, between(0.22, 0.86))
    }
  } else if (style === 17) {
    // Translucent jellyfish. Draw the filaments behind the fluted bell.
    wash(tone('#a0e8f0', '#104252'), tone('#98c2e2', '#0c1e40'), tone('#ddcff0', '#20123c'))
    const caustic = tone('#fafffe', '#93ffe6')
    const rays = gradient(0, h * 0.75, caustic, caustic + '00')
    for (let j = 0; j < 17; j++) {
      const x = (j * 79) % w,
        drift = (x - 720) * 0.63
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 6 + 45 * cos(j * 4) ** 2, 0)
      c.lineTo(x + drift + 132, h * 0.75)
      c.lineTo(x + drift, h * 0.75)
      fill(rays, 0.07)
    }
    for (let i = 0; i < 190 * area; i++) {
      const r = between(0.7, 4),
        x = rand() * w,
        y = rand() * h
      ellipse(x, y, r, r, tone('#ebffff', '#d2e6e6'), between(0.12, 0.55))
    }
    for (let i = 0; i < Math.max(3, Math.ceil(h / 290)); i++) {
      const x = (i % 2 ? 0.75 : 0.24) * w + between(-75, 75)
      const y = min(h * 0.37, 235) + i * 275
      const size = (i % 3 === 0 ? 1.19 : between(0.5, 0.91)) * unit
      const neon = i % 2 ? tone('#95ffff', '#7be6e6') : tone('#ffd5f1', '#e6bbd7')
      mist(x, y, size * 235, neon, 0.26)
      c.save()
      c.translate(x, y)
      c.rotate(i % 2 ? 0.34 : -0.28)
      c.scale(size, size)
      for (let j = -7; j <= 7; j++) {
        c.beginPath()
        const length = between(180, 382)
        const steps = c.canvas.width >= 400 ? 104 : 46
        for (let k = 0; k <= steps; k++) {
          const t = k / steps
          c.lineTo(
            j * 13 * (1 - t * 0.58) + sin(t * 10 + j * 0.37) * 26 * t + sin(t * 26 + j) * 6,
            t * length,
          )
        }
        const thread = dark ? neon : j % 3 ? pigment('#6267ae') : pigment('#885f9c')
        stroke(gradient(0, length, thread, thread + '00'), dark ? 0.72 : 0.57, j % 3 ? 1.8 : 6.2)
        if (c.canvas.width >= 400 && j % 3 === 0)
          stroke(gradient(0, length, caustic, caustic + '00'), 0.78, 1.25)
      }
      for (let j = -2; j <= 2; j++) {
        c.beginPath()
        const length = 146 + 65 * cos(j * 4)
        for (let k = 0; k <= 95; k++) {
          const t = k / 95
          const x = 26 * j + 12 * sin(11 * t + j) + 9 * cos(k * 1.1)
          c.moveTo(x, length * t)
          c.quadraticCurveTo(x - 8, length * t + 4, x + 16 * (1 - t), length * t + 12)
        }
        stroke(neon, 0.29, 1.2)
      }
      ellipse(0, 0, 134, 21, neon, 0.32)
      c.beginPath()
      c.ellipse(0, 0, 129, 18, 0, 0, PI)
      stroke(caustic, 0.48, 1.4)
      c.beginPath()
      c.moveTo(-138, 0)
      c.bezierCurveTo(-145, -193, 145, -193, 138, 0)
      for (let j = 0; j < 12; j++) c.quadraticCurveTo(126 - j * 23, 30, 115 - j * 23, 0)
      fill(gradient(-148, 18, tone('#ffffff', '#e6e6e6'), neon, tone('#8d7acc', '#40348c')), 0.65)
      stroke(tone('#f1ffff', '#d7e6e6'), 0.84, 3)
      c.save()
      c.clip()
      mist(-47, -88, 113, caustic, 0.52)
      if (!preview) {
        const veil = gradient(-142, 14, caustic, neon + '00', caustic)
        for (let j = -6; j < 6; j++) {
          c.beginPath()
          c.moveTo(0, -144)
          c.bezierCurveTo(j * 19, -120, j * 26, -42, j * 23, 0)
          c.quadraticCurveTo(j * 23 + 11.5, 30, (j + 1) * 23, 0)
          c.bezierCurveTo((j + 0.6) * 26, -42, (j + 0.7) * 19, -120, 0, -144)
          fill(veil, 0.46)
          mist(j * 23 + 11.5, 8, 14, caustic, 0.6)
        }
      }
      for (let k = 0; k < 100; k++) {
        const r = 0.8 + 2.2 * sin(k) ** 4
        ellipse(129 * sin(k * 71), -66 + 69 * cos(k * 8.87), r, r, caustic, 0.61)
      }
      for (let k = 0; k < 4; k++) {
        c.beginPath()
        c.ellipse(0, -k * 5, 146, 55 + k * 4, 0, PI, tau)
        stroke(neon, 0.51, 1.4)
      }
      for (let j = -5; j <= 5; j++) {
        c.beginPath()
        c.moveTo(0, -144)
        c.bezierCurveTo(j * 19, -120, j * 26, -42, j * 23, 0)
        stroke(neon, 0.64, 2.4)
        if (c.canvas.width >= 400) {
          c.setLineDash([0.9, 5])
          stroke(caustic, 0.88, 1.6)
          c.setLineDash([])
        }
      }
      for (let k = 0; k < 4; k++) {
        const a = (k + 0.5) * PI / 2
        ellipse(26 * cos(a), -64 + 16 * sin(a), 15, 10, neon, 0.24, a)
        stroke(caustic, 0.55, 1.6)
      }
      ellipse(-40, -103, 37, 10, tone('#ffffff', '#e6e6e6'), 0.5, -0.41)
      c.restore()
      for (let j = -5; j <= 5; j++)
        ellipse(j * 23, 0, 2.6, 2.6, caustic, 0.94)
      c.restore()
    }
  } else if (style === 18) {
    // Overlapping seigaiha fans with a gilt rim and a woven underprint.
    wash(tone('#def1f2', '#14213c'), tone('#b5c3d9', '#193e5b'), tone('#fff1ce', '#0d1d29'))
    const radius = 128
    // Stamp the two fan colours at output resolution instead of tessellating
    // hundreds of identical dashed arcs on the long mobile canvas.
    const edge = 2 * Math.ceil(((radius + 2) * c.canvas.width) / w)
    const fans = [tone('#91c5bd', '#234c5f'), tone('#a1b5d5', '#1e314b')].map((body) => {
      const fan = document.createElement('canvas')
      fan.width = edge
      fan.height = edge / 2
      const pen = fan.getContext('2d')
      if (!pen) return null
      const x = radius + 2,
        y = x
      pen.scale(edge / (2 * x), edge / (2 * x))
      const trace = (color: Color, opacity: number, width: number) => {
        pen.globalAlpha = opacity
        pen.strokeStyle = color
        pen.lineWidth = width
        pen.stroke()
      }
      pen.beginPath()
      pen.arc(x, y, radius, PI, tau)
      pen.fillStyle = gradient(y - radius, y, body, tone('#edf5f0', '#0b1729'))
      pen.globalAlpha = 0.9
      pen.fill()
      const rim = pen.createLinearGradient(x - radius, y, x + radius, y)
      rim.addColorStop(0, tone('#b48445', '#956b44'))
      rim.addColorStop(0.36, tone('#fff9c7', '#ffe6a7'))
      rim.addColorStop(0.63, tone('#cb8e56', '#b6734d'))
      rim.addColorStop(1, tone('#fff0bc', '#ffdba8'))
      pen.beginPath()
      for (let k = 1; k < 47; k++) {
        const a = PI * (1 + k / 47)
        pen.moveTo(x + 24 * cos(a), y + 24 * sin(a))
        pen.lineTo(x + 121 * cos(a), y + 121 * sin(a))
      }
      trace(rim, 0.28, 1.1)
      for (let band = 0; band < 8; band++) {
        pen.beginPath()
        pen.arc(x, y, radius - 3 - band * 15, PI, tau)
        trace(tone('#376782', '#091a32'), 0.44, band ? 6 : 8)
        trace(
          band % 4 === 0 ? rim : tone('#ffffff', '#a7cbd5'),
          band % 4 === 0 ? 0.96 : 0.63,
          band === 0 ? 4 : 2.5,
        )
      }
      if (!preview) {
        pen.beginPath()
        for (let k = 0; k < 24; k++) {
          const a = PI * (1 + (k + 0.5) / 24)
          pen.moveTo(x + 98 * cos(a), y + 98 * sin(a))
          for (const side of [-1, 1]) {
            pen.quadraticCurveTo(x + 103 * cos(a + side * 0.085), y + 103 * sin(a + side * 0.085),
              x + (side < 0 ? 108 : 98) * cos(a), y + (side < 0 ? 108 : 98) * sin(a))
          }
        }
        trace(rim, 0.96, 1.6)
      }
      pen.setLineDash([2, 5])
      pen.beginPath()
      pen.arc(x, y, 117, PI, tau)
      pen.moveTo(x - 57, y)
      pen.arc(x, y, 57, PI, tau)
      trace(rim, 0.93, 3)
      pen.setLineDash([])
      for (let k = 1; k < 16; k++) {
        const a = PI * (1 + k / 16)
        pen.save()
        pen.translate(x + 88 * cos(a), y + 88 * sin(a))
        pen.rotate(a)
        pen.beginPath()
        pen.moveTo(-4, 0)
        pen.lineTo(0, 2.2)
        pen.lineTo(4, 0)
        pen.lineTo(0, -2.2)
        pen.closePath()
        pen.fillStyle = rim
        pen.globalAlpha = 0.92
        pen.fill()
        pen.restore()
      }
      if (c.canvas.width >= 400) {
        for (let k = 0; k < 9; k++) {
          const a = PI + (k + 0.5) * PI / 9
          pen.beginPath()
          pen.ellipse(x + 12 * cos(a), y + 12 * sin(a), 5, 1.9, a, 0, tau)
          pen.fillStyle = rim
          pen.globalAlpha = 0.84
          pen.fill()
        }
        pen.beginPath()
        pen.arc(x, y, 7, PI, tau)
        trace(rim, 0.95, 2)
      }
      return fan
    })
    c.globalAlpha = 1
    for (let row = -1; row < h / 64 + 3; row++) {
      for (let j = -1; j < 5; j++) {
        const x = (2 * j + (row & 1)) * radius,
          y = row * 64
        const fan = fans[rand() < 0.2 ? 0 : 1]
        if (fan) c.drawImage(fan, x - radius - 2, y - radius - 2, 2 * (radius + 2), radius + 2)
      }
    }
    for (let i = 0; i < area * 460; i++)
      line(rand() * w, rand() * h, between(2, 14), 0, tone('#ffedc6', '#e6d4ad'), 0.48, 1.2)
  } else if (style === 19) {
    wash(tone('#abd0ef', '#1d1e3d'), tone('#ffe0da', '#4f3b52'), tone('#fbeac5', '#163043'))
    const honey = tone('#fff8ca', '#ffd493')
    mist(128, h * 0.68, 442, honey, 0.51)
    if (dark) stars(h)
    for (let i = 0; i < 4 * area; i++) {
      const x = rand() * w,
        y = rand() * h
      for (let j = 0; j < 9; j++)
        ellipse(
          x + between(-130, 130),
          y + between(-20, 20),
          between(54, 136),
          between(12, 29),
          tone('#fff7ec', '#e6ddd3'),
          dark ? 0.06 : 0.21,
        )
    }
    const ridge = h * 0.78
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      for (let x = 0; x <= w; x += 4)
        c.lineTo(
          x,
          ridge +
            (h - ridge) * i * 0.23 +
            unit * (56 * sin(x * 0.006 + i) + 24 * cos(x * 0.015 + i * 2)),
        )
      c.lineTo(w, h + 90)
      c.lineTo(0, h + 90)
      fill(tone('#699f92', '#102034'), 0.22 + i * 0.12)
      for (let j = 0; j < 65; j++) {
        const x = 500 + 485 * sin(j * 7.5 + i)
        const y =
          ridge + (h - ridge) * i * 0.23 + unit * (56 * sin(x * 0.006 + i) + 24 * cos(x * 0.015 + i * 2))
        line(x, y + 5 + 17 * sin(j * 23) ** 2, 4, 0, honey, 0.68, 2)
      }
    }
    const count = max(3, Math.ceil(h / 335))
    for (let i = 0; i < count; i++) {
      const offset = between(-54, 54)
      const size = (i % 3 === 0 ? 1 : between(0.31, 0.69)) * unit
      const x = min(w - 114 * size, [640, 204, 882, 392][i % 4] + offset)
      const y = i === 0 ? min(204, h * 0.3) : min(h - 183 * size, h * (0.19 + 0.65 * i / (count - 1)))
      c.save()
      c.translate(x, y)
      c.scale(size, size)
      line(-21, 104, 7, 41, tone('#6a5566', '#503b4d'), 0.7, 2)
      line(21, 104, -7, 41, tone('#6a5566', '#503b4d'), 0.7, 2)
      c.globalAlpha = 0.96
      c.fillStyle = tone('#9d6a56', '#3c212c')
      c.fillRect(-15, 143, 30, 22)
      c.fillStyle = tone('#ffd7a7', '#e6bd8d')
      c.fillRect(-17, 143, 34, 4)
      for (let j = -2; j <= 2; j++) {
        line(j * 10, 103, -j * 3, 40, honey, 0.88, 1.1)
        line(j * 5, 148, 0, 16, honey, 0.52, 1.3)
      }
      for (let v = 151; v < 165; v += 4) line(-15, v, 30, 0, honey, 0.52, 1.2)
      mist(0, 118, 54, honey, dark ? 0.87 : 0.58)
      ellipse(0, 119, 4, 12, honey, 0.94)
      line(-6, 133, 12, 0, tone('#633f36', '#27182c'), 1, 3)
      for (const side of [-1, 1]) line(5 * side, 134, 0, 9, honey, 0.92, 1.7)
      for (let j = 6; j > 0; j--) {
        const r = j * 17
        c.beginPath()
        c.moveTo(0, -115)
        c.bezierCurveTo(-r * 1.5, -115, -r * 1.11, 31, -r * 0.23, 112)
        c.lineTo(r * 0.23, 112)
        c.bezierCurveTo(r * 1.11, 31, r * 1.5, -115, 0, -115)
        fill(
          j % 2
            ? gradient(
                -105,
                112,
                tone('#ffefbc', '#e6d5a3'),
                tone('#fffce0', '#e6e3c7'),
                tone('#e7b47e', '#cd9b65'),
              )
            : gradient(
                -105,
                112,
                tone('#ffad90', '#e69477'),
                i % 2 ? tone('#6298b5', '#487f9c') : tone('#e36574', '#ca4c5a'),
                tone('#b04d69', '#96334f'),
              ),
          dark ? 0.71 : 0.99,
        )
        stroke(honey, 0.75, 1.3)
        if (c.canvas.width >= 400) {
          c.setLineDash([1.4, 3.8])
          stroke(tone('#8d3b4f', '#67263b'), 0.86, 0.83)
          c.setLineDash([])
        }
        if (j === 6) {
          c.save()
          c.clip()
        }
      }
      const shade = c.createRadialGradient(-43, -62, 5, 0, -27, 131)
      shade.addColorStop(0, honey)
      shade.addColorStop(0.52, honey + '00')
      shade.addColorStop(0.88, tone('#62223d', '#2f1936'))
      shade.addColorStop(1, honey)
      c.globalAlpha = 0.52
      c.fillStyle = shade
      c.fillRect(-130, -120, 260, 240)
      if (!preview) {
        // Scalloped braid hangs from the curved upper seam.
        const seam = (u: number) => -41 - 19 * (u / 123) ** 2
        for (let k = -5; k < 5; k++) {
          const x = k * 23
          c.beginPath()
          c.moveTo(x, seam(x))
          c.quadraticCurveTo(x + 11.5, seam(x + 11.5) + 32, x + 23, seam(x + 23))
          stroke(honey, 0.94, 2)
          ellipse(x, seam(x), 2.7, 3.6, honey, 1)
        }
      }
      for (const y of [-65, -60, 16, 47, 52, 99]) {
        c.beginPath()
        c.moveTo(-123, y)
        c.quadraticCurveTo(0, y + 38, 123, y)
        stroke(honey, 0.86, 2)
      }
      for (let k = -5; k <= 5; k++) {
        const x = k * 15,
          y = 40 - x * x * 0.0012
        c.beginPath()
        c.moveTo(x, y - 12)
        c.lineTo(x + 7, y)
        c.lineTo(x, y + 12)
        c.lineTo(x - 7, y)
        c.closePath()
        fill(k % 2 ? honey : tone('#a73255', '#944271'), 0.92)
        stroke(honey, 0.74, 0.95)
        ellipse(x, y, 1.8, 2.8, k % 2 ? tone('#aa4559', '#954858') : honey, 0.96)
      }
      c.restore()
      c.restore()
    }
  } else if (style === 4) {
    const shore = min(h * 0.45, horizon * 1.8)
    const coast = tone('#476384', '#071525')
    const frost = tone('#f0ffff', '#9adeeb')
    wash(tone('#7997d8', '#0c1238'), tone('#c3faee', '#125665'), tone('#8da5ca', '#171837'))
    mist(600, shore, 480, tone('#fffdf0', '#377d9f'), 0.64)
    stars(shore)
    // Each curtain has a luminous hem, a veil and its own fragmented reflection.
    for (let i = 0; i < 3; i++) {
      const hue = [tone('#89ffce', '#56ffd0'), tone('#e5c2ff', '#b992ff'), tone('#5ee9f9', '#4ce8fe')][i]
      const phase = i * 2.1
      const edge = (x: number) =>
        shore *
        (0.41 +
          i * 0.115 +
          0.17 * sin(x * 0.006 + phase) +
          0.063 * cos(x * 0.014 - phase) +
          0.016 * sin(x * 0.038 + i))
      const depth = min(500, shore)
      for (let j = 1; j <= 13; j++) {
        const lift = depth * (j / 13) ** 1.65 * -0.67
        c.beginPath()
        for (let x = -110; x <= w + 50; x += 5) c.lineTo(x, edge(x))
        for (let x = w + 50; x >= -110; x -= 5) {
          c.lineTo(x - lift * 0.21, edge(x) + lift * (1 + 0.18 * sin(x * 0.012 + i)))
        }
        fill(hue, 0.049)
      }
      c.beginPath()
      for (let x = -4; x <= w + 4; x += 2) c.lineTo(x, edge(x))
      stroke(hue, 0.57, 3.5)
      stroke(frost, 0.51, 0.85)
      if (!preview) {
        // Pleats follow the same magnetic field as the curtain.
        for (let x = -40; x < w; x += 13) {
          const rise = depth * (0.36 + 0.14 * sin(x * 0.027 + phase))
          const y = edge(x)
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + rise * 0.23, y - rise)
          c.lineTo(x + 8, edge(x + 8))
          fill(gradient(y - rise, y, hue + '00', hue, frost), 0.12 + 0.08 * cos(x * 0.064))
        }
      }
      // Break reflections at ripples instead of mirroring a solid curtain.
      for (let j = 0; j < 360 * area; j++) {
        const x = (j * 137.52) % w
        const t = (j * 0.417) % 1
        const y = 2 * shore - edge(x) + depth * t * t
        line(x - 12, y, 13 + t * 43, 0, hue, 0.38 * (1 - t), 1.6 + t * 2)
      }
      for (let x = -110; x <= w; x += between(1, 5)) {
        const y = edge(x)
        const dy = depth * (0.36 + 0.15 * sin(x * 0.029 + i) + rand() * 0.24)
        const strength = 0.09 + 0.06 * sin(x * 0.017 + phase) + 0.11 * rand()
        line(x, y, dy * 0.21, -dy, hue, strength, between(0.6, 3))
        line(x, y, 3, -15, frost, strength * 0.76, 2)
      }
    }
    water(shore, 480, tone('#92d0dc', '#105e68'), frost)
    for (let i = 0; i < 4; i++) {
      const ridge = (x: number) => {
        const p = x * 0.018 + i * 2
        const rise = Math.abs(x / w - 0.54) * 0.62 + 0.06 * sin(p) + 0.023 * cos(p * 2.1)
        return min(shore, shore * (0.88 + i * 0.098 - rise - 0.013 * sin(p * 7)))
      }
      c.beginPath()
      for (let x = 0; x <= w; x += 4) c.lineTo(x, ridge(x))
      for (let x = w; x >= 0; x -= 2) {
        const height = shore - ridge(x)
        const ripple = 2.2 * sin(x * 0.046 + i) + 0.84 * sin(x * 0.18)
        c.lineTo(x, shore + height + min(1, height / 9) * ripple)
      }
      fill(gradient(shore * 0.6, shore * 1.5, coast, coast, coast + '00'), 0.43 + i * 0.17)
      for (let x = 0; x < w; x += between(3, 8)) {
        const y = ridge(x)
        if (y > shore - 1) continue
        if (i < 2) {
          const drop = max(0, ridge(x + 16) - y) + rand() * 9
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + 16, min(shore, y + drop))
          c.lineTo(x + 6, min(shore, y + drop * 0.74))
          fill(frost, rand() * 0.5)
        } else {
          const size = between(4, 24) * unit
          c.beginPath()
          c.moveTo(x - size * 0.21, y + 3)
          c.lineTo(x, y - size)
          c.lineTo(x + size * 0.21, y + 3)
          fill(coast, 0.85)
        }
      }
    }
    const haze = c.createLinearGradient(260, shore, 780, shore)
    haze.addColorStop(0, frost + '00')
    haze.addColorStop(0.5, frost)
    haze.addColorStop(1, frost + '00')
    line(260, shore, 520, 0, haze, 0.56, 1.2)
    // Diffuse ribbons of reflected sky stay horizontal on the water.
    if (c.canvas.width >= 400) {
      c.save()
      c.translate(w * 0.51, shore)
      c.scale(1, 0.13)
      mist(0, 46, 250, frost, 0.47)
      c.restore()
      for (let i = 0; i < 84; i++) {
        const t = i / 84
        const u = 505 + 152 * sin(i * 4.77) * t
        line(u, shore + 2 + t ** 1.65 * 128, 4 + t * 20, 0, frost, (1 - t) * 0.65, 1)
      }
    }
    for (let i = 0; i < 680 * area; i++) {
      const t = rand(),
        x = rand() * w,
        y = shore + t * (h - shore)
      const len = between(4, 37) * (0.6 + 2.3 * t)
      ellipse(x, y, len, between(0.4, 1.7) * (1 + t), i % 3 ? coast : frost, between(0.05, 0.28))
    }
  } else if (style === 5) {
    const pink = tone('#ffa698', '#a54258')
    const warm = tone('#ffcf83', '#ff804a')
    const light = tone('#fffde1', '#ffdcac')
    const rock = tone('#716186', '#221d42')
    const bay = min(h * 0.41, horizon * 1.46)
    const sun = 688
    wash(tone('#a7aadf', '#231d43'), pink, tone('#93d9e5', '#224967'))
    c.fillStyle = gradient(0, bay, tone('#9da6dc', '#251e49'), pink, warm)
    c.fillRect(0, 0, w, bay)
    mist(sun, bay * 0.74, 425, warm, 0.86)
    moon(sun, bay * 0.72, min(84, bay * 0.23), light)
    // Wind-sheared cirrus with gold undersides.
    for (let i = 0; i < 16; i++) {
      const cx = between(-30, w + 30),
        cy = bay * between(0.03, 0.91)
      const span = between(58, 226)
      for (let j = 0; j < 17; j++) {
        const dx = (rand() + rand() - 1) * span
        const y = cy - dx * 0.073 - rand() ** 2 * 0.09 * span
        ellipse(
          cx + dx,
          y,
          span * between(0.1, 0.54),
          between(0.5, 5),
          j % 3 ? pink : rock,
          0.12,
          -0.073,
        )
        if (j % 3 === 0) ellipse(cx + dx, y + 4, span * 0.29, 0.95, light, 0.46, -0.073)
      }
    }
    c.fillStyle = gradient(bay, h, pink, tone('#9fc8dd', '#425178'), tone('#67b3c7', '#133655'))
    c.globalAlpha = 1
    c.fillRect(0, bay, w, h - bay)
    mist(sun, bay, 250, warm, 0.54)
    water(bay, sun, tone('#ffc5ad', '#732f57'), light)
    for (let i = 0; i < 820 * area; i++) {
      const depth = rand() ** 1.7
      const x = sun + (rand() + rand() - 1) * (83 + 260 * depth)
      const y = bay + depth * (h - bay)
      ellipse(
        x,
        y,
        between(1, 14) * (0.45 + depth),
        between(0.44, 1.7),
        i % 4 ? light : warm,
        (1 - depth) * between(0.22, 0.99),
      )
    }
    // Counterposed headlands and their broken reflections.
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 ? -1 : 1
      const base = bay + i ** 2 * 4 * unit
      const span = [548, 230, 380, 155, 218][i]
      c.beginPath()
      c.moveTo(dir > 0 ? 0 : w, base)
      for (let j = 0; j <= span; j += 3) {
        const x = dir > 0 ? j : w - j
        const relief = 84 + 31 * cos(j * 0.034 + 2 * i) + 11 * sin(j * 0.074) + rand() * 6
        const rise = unit * (1 - j / span) ** 0.65 * relief
        c.lineTo(x, base - rise)
      }
      c.lineTo(dir > 0 ? span : w - span, base)
      fill(gradient(base - 85, base, rock, tone('#a57491', '#3c2e50')), 0.44 + i * 0.13)
      for (let j = 0; j < 100; j++) {
        const x = rand() * span
        ellipse(
          dir > 0 ? x : w - x,
          base + rand() ** 2 * (1 - x / span) * 88,
          between(2, 30),
          1.5,
          rock,
          0.26,
        )
      }
    }
    // Swells are open paths so the fill cannot leave rectangular seams.
    const waves = Math.ceil(9 * area)
    for (let i = 0; i < waves; i++) {
      const t = (i + 0.5) / waves
      const y = bay + (h - bay) * t ** 1.44
      const a = rand() * tau
      const crest = (x: number) =>
        y + t * (45 * sin(x * 0.006 + a) + 14 * cos(x * 0.015 + a) + 2 * sin(x * 0.076))
      c.beginPath()
      for (let x = 0; x <= w; x += 4) c.lineTo(x, crest(x))
      stroke(light, 0.56, 0.7 + t)
      c.lineTo(w, y + 160)
      c.lineTo(0, y + 160)
      fill(gradient(y - 60, y + 135, tone('#beeaff', '#67aec8'), rock + '00'), 0.58)
      for (let j = 0; j < 95; j++) {
        const x = rand() * w
        ellipse(
          x,
          crest(x) + t * rand() ** 3 * 22,
          between(0.6, 5),
          between(0.4, 1.6),
          light,
          rand() * 0.64,
        )
      }
    }
    // Distant sails: the keel and its narrow reflection share a waterline.
    for (const [x, y, r] of [[471, bay + 31, 31], [831, bay + 94, 52]]) {
      c.beginPath()
      c.moveTo(x - r * 0.44, y)
      c.lineTo(x + r * 0.45, y - 2)
      c.lineTo(x + r * 0.27, y + r * 0.12)
      c.lineTo(x - r * 0.3, y + r * 0.12)
      fill(rock, 0.94)
      line(x, y, 0, -r, rock, 0.97, 1.4)
      if (!preview) {
        line(x - 0.4 * r, y, 0.8 * r, -2, light, 0.95, 1)
        c.beginPath()
        c.moveTo(x, y - r)
        c.lineTo(x - r * 0.32, y - r * 0.94)
        c.lineTo(x, y - r * 0.87)
        fill(tone('#e75442', '#ff947c'), 1)
        for (let j = 1; j <= 8; j++) {
          const d = r * (0.34 + j * 0.15)
          line(x - d, y + j * 1.15, -d * 0.5, 1.2, light, 0.64 - j * 0.06, 1.3)
        }
      }
      for (const side of [-1, 1]) {
        c.beginPath()
        c.moveTo(x + side * 2, y - r * (side > 0 ? 0.88 : 0.72))
        c.quadraticCurveTo(x + side * r * 0.26, y - r * 0.35, x + side * r * 0.35, y - r * 0.12)
        c.lineTo(x + side * 2, y - r * 0.072)
        fill(side > 0 ? light : warm, 0.91)
        stroke(rock, 0.42, 0.72)
      }
      for (let j = 0; j < 14; j++)
        line(x - 0.24 * r + 5 * sin(j * 3.1), y + r * 0.17 + j * 2, r * (0.54 - j * 0.028), 0,
          j < 4 ? rock : light, 0.57 - j * 0.036, 1.3)
    }
    // Sunset glitter sits on the crests as well as behind them.
    for (let i = 1; i < 128 * area; i++) {
      const t = (i * 0.618) % 1
      const x = sun + sin(i * 7.23) * (36 + t * 108) * cos(i * 0.73)
      const y = bay + t * (h - bay)
      line(x, y, 4 + t * 24, 0, light, 0.76 - 0.46 * t, 1.4)
    }
    for (let i = 0; i < 7; i++) {
      const x = 252 + 37 * i,
        y = bay * 0.32 + (i - 4) ** 2 * 3 + between(-14, 14),
        r = between(6, 16)
      c.beginPath()
      c.moveTo(x - r, y - r * 0.44)
      c.quadraticCurveTo(x - 4, y - 6, x, y)
      c.quadraticCurveTo(x + 4, y - 9, x + r, y - r * 0.54)
      stroke(rock, 0.82, 1.8)
    }
  } else if (style === 6) {
    wash(tone('#7186bf', '#07102b'), tone('#b3a6d3', '#312047'), tone('#76adc8', '#08384b'))
    const x = 655,
      y = min(h * 0.28, 560)
    const gold = tone('#ffefc2', '#ffd997')
    const ice = tone('#f9ffff', '#d3f8ff')
    const lavender = tone('#f7dffb', '#9e77f6')
    // A dusty diagonal Milky Way behind the polar arcs.
    if (!preview) {
      const dust = tone('#694686', '#120937')
      for (let j = 0; j < 66; j++) {
        const cy = j * h / 65
        const cx = 860 - 730 * j / 65 + 49 * sin(j * 0.28) + 14 * cos(j * 1.6)
        mist(cx - 72, cy, 78 + 25 * cos(j * 1.7), j % 4 ? lavender : gold, 0.19)
        mist(cx, cy, 42 + 18 * sin(j * 2.1), dust, dark ? 0.24 : 0.13)
      }
    }
    for (let i = 0; i < 80 * area; i++) {
      const cy = rand() * h
      const cx = 860 - (730 * cy) / h + (rand() + rand() - 1) * 410
      mist(cx, cy, between(26, 184), i % 3 ? lavender : ice, between(0.04, 0.19))
      for (let j = 0; j < 12; j++) {
        const size = between(0.2, 1.25)
        ellipse(cx + between(-94, 94), cy + between(-76, 76), size, size, ice, between(0.24, 0.8))
      }
    }
    stars(h)
    mist(x, y, 235, tone('#fff0e1', '#776de1'), 0.56)
    const distance = Math.hypot(x, h - y)
    for (let i = 0; i < 440 * area; i++) {
      const r = between(18, distance)
      const start = rand() * tau
      const arc = between(0.09, 1.42)
      const sx = x + r * cos(start),
        sy = y + r * sin(start)
      const ex = x + r * cos(start + arc),
        ey = y + r * sin(start + arc)
      const hue = [gold, ice, ice, lavender, ice][i % 5]
      const beam = c.createLinearGradient(sx, sy, ex, ey)
      beam.addColorStop(0, hue)
      beam.addColorStop(1, hue + '00')
      c.beginPath()
      c.arc(x, y, r, start, start + arc)
      if (i % 7 === 0) stroke(beam, 0.1, 6)
      stroke(beam, between(0.26, 0.94), between(0.6, 2.1))
      if (i % 5 === 0) {
        const size = between(0.9, 2.4)
        mist(sx, sy, 8 * size, hue, 0.52)
        ellipse(sx, sy, size, size, ice, 0.93)
        if (i % 20 === 0) {
          line(sx - 4 * size, sy, 8 * size, 0, hue, 0.74, 1)
          line(sx, sy - 5 * size, 0, 10 * size, hue, 0.74, 1)
        }
      }
    }
    // Tapered rays and two faint diffraction rings around the pole star.
    for (const radius of [19, 29]) {
      c.beginPath()
      c.arc(x, y, radius, 0, tau)
      stroke(ice, 0.42, 0.84)
    }
    for (let i = 0; i < 12; i++) {
      c.save()
      c.translate(x, y)
      c.rotate((i * tau) / 12)
      c.beginPath()
      c.moveTo(-2, 0)
      c.lineTo(0, i % 3 ? -23 : -68)
      c.lineTo(2, 0)
      fill(gradient(-68, 0, gold + '00', ice), 0.92)
      c.restore()
    }
    mist(x, y, 52, gold, 0.8)
    ellipse(x, y, 4, 4, ice, 1)
    for (let i = 0; i < 8; i++) {
      const len = i % 2 ? 13 : 36
      line(x, y, len * cos((i * PI) / 4), len * sin((i * PI) / 4), ice, 0.77, 1.4)
    }
  } else if (style === 7) {
    wash(tone('#fef3dd', '#322544'), tone('#c3dccb', '#1e3d44'), tone('#87b7a7', '#102731'))
    const stem = tone('#48775f', '#408475')
    const blade = tone('#9cb968', '#99ba73')
    const pollen = tone('#fff5b1', '#ffe699')
    const blush = tone('#fffdf3', '#ffe3cd')
    const ochre = tone('#b16e4c', '#9c5943')
    const petals = [
      tone('#fc8272', '#f08780'),
      tone('#fffdfa', '#fff4de'),
      tone('#f6ac43', '#f5b355'),
      tone('#ba92e8', '#bf94e6'),
    ]
    for (let i = 0; i < 32 * area; i++) {
      const x = rand() * w,
        y = rand() * h
      mist(x, y, between(72, 164), pollen, dark ? 0.1 : 0.3)
    }
    // Layered sweeps of tapered grass organise the field along the wind.
    for (let i = 0; i < 430 * area; i++) {
      const x = between(-50, w + 90),
        y = between(0, h + 120)
      const lean = 76 + 48 * sin(y * 0.009 + x * 0.003)
      const len = between(55, 214)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x - lean * 0.23, y - len * 0.69, x - lean, y - len)
      c.quadraticCurveTo(x - lean * 0.36, y - len * 0.58, x - 8, y)
      const color = i % 4 ? stem : blade
      fill(gradient(y - len, y, color, color, color + '00'), between(0.05, 0.29))
    }
    for (let i = 0; i < 99 * area; i++) {
      const x = rand() * w,
        y = rand() * h
      const layer = i / (99 * area)
      const r = between(7, 15) + 27 * layer ** 3
      const wind = 84 + 56 * sin(y * 0.009 + x * 0.003)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + wind, y + r * 3, x + wind * 0.65, y + r * 9)
      stroke(gradient(y, y + r * 9, stem, stem, stem + '00'), 0.48 + layer * 0.33, r * 0.07)
      for (const t of [0.28, 0.52]) {
        const sx = x + wind * (2 * t - 1.35 * t * t)
        const sy = y + r * (6 * t + 3 * t * t)
        const dx = r * (t < 0.4 ? 1.4 : -1.96)
        c.beginPath()
        c.moveTo(sx, sy)
        c.quadraticCurveTo(sx + dx * 0.16, sy - r * 1.7, sx + dx, sy - r * 1.9)
        c.quadraticCurveTo(sx + dx * 0.7, sy - r * 0.42, sx, sy)
        fill(gradient(sy - r * 2, sy, blade, stem), 0.73)
        c.save()
        c.clip()
        line(sx, sy, dx, -r * 1.9, pollen, 0.43, 0.86)
        if (c.canvas.width >= 400 && r > 17) {
          for (let n = 1; n < 6; n++) {
            const t = n / 8
            for (const side of [-1, 1])
              line(sx + t * dx, sy - 1.9 * t * r, side * dx * 0.28, -r * 0.46, pollen, 0.39, 0.72)
          }
        }
        c.restore()
      }
      const petal = petals[i % 4]
      const count = [5, 10, 7, 6][i % 4]
      c.save()
      c.translate(x, y)
      c.rotate(between(-0.68, 0.26))
      c.scale(1, between(0.47, 0.96))
      const colour = c.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.18)
      colour.addColorStop(0, ochre)
      colour.addColorStop(0.44, petal)
      colour.addColorStop(0.83, petal)
      colour.addColorStop(1, blush)
      for (let j = 0; j < count; j++) {
        c.rotate(tau / count)
        const len = r * between(0.9, 1.18)
        const breadth = (r * 2.55) / count
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(len * 0.63, -breadth, len * 1.16, -breadth, len, 0)
        c.bezierCurveTo(len * 1.14, breadth, len * 0.7, breadth, 0, 0)
        fill(colour, 0.47 + layer * 0.45)
        stroke(blush, 0.41, 0.85)
        if (!preview && r > 18) {
          c.beginPath()
          c.moveTo(0, 0)
          c.bezierCurveTo(len * 0.63, -breadth, len * 1.16, -breadth, len, 0)
          c.quadraticCurveTo(len * 0.62, -breadth * 0.32, 0, 0)
          fill(gradient(-breadth, 0, blush, petal, ochre), 0.41)
        }
        if (r > 18) {
          line(0, 0, len * 0.81, 0, blush, 0.43, 0.86)
          for (const side of [-1, 1]) {
            c.beginPath()
            c.moveTo(r * 0.2, 0)
            c.quadraticCurveTo(len * 0.44, side * breadth * 0.62, len * 0.9, side * breadth * 0.31)
            stroke(blush, 0.35, 0.75)
          }
        }
      }
      ellipse(0, 0, r * 0.26, r * 0.26, ochre, 0.87)
      for (let k = 0; k < 11; k++) {
        const a = k * 2.4,
          radius = r * 0.071 * Math.sqrt(k)
        ellipse(radius * cos(a), radius * sin(a), r * 0.044, r * 0.044, pollen, 0.89)
      }
      c.restore()
    }
    for (let i = 0; i < 140 * area; i++) {
      const size = between(0.5, 2.4)
      ellipse(rand() * w, rand() * h, size, size, pollen, between(0.22, 0.77))
    }
  } else if (style === 8) {
    const sand = tone('#ffc98e', '#b66a40')
    const rose = tone('#d48077', '#823e4d')
    const shade = tone('#9e6079', '#38213e')
    const gold = tone('#fff4c4', '#f3bf83')
    wash(tone('#cdc3ee', '#221b42'), tone('#ffdbaf', '#71384c'), sand)
    const sunY = min(128, horizon * 0.5)
    mist(323, sunY, 380, gold, 0.33)
    if (dark) {
      const duneSeed = seed
      stars(horizon)
      seed = duneSeed
    }
    moon(323, sunY, min(75, horizon * 0.29), tone('#fff1bd', '#e6d7a4'))
    const n = max(4, Math.round(h / 172))
    const sky = min(88, h * 0.046)
    const step = (h - sky) / n
    for (let i = 0; i < n; i++) {
      const y = sky + (i + 1.15) * step
      const peak = i % 2 ? between(60, 544) : between(548, 952)
      const width = between(183, 430)
      const phase = between(-0.45, 0.45)
      const height = between(0.48, 0.82)
      const crest = (x: number) => {
        const p = (x - peak) / width
        return (
          y + step * (0.17 * sin(3 * p + phase) - height * Math.exp(-p * p) + 0.1 * cos(x * 0.007 + i))
        )
      }
      c.beginPath()
      for (let x = 0; x <= w; x += 5) c.lineTo(x, crest(x))
      c.lineTo(w, h + step)
      c.lineTo(0, h + step)
      fill(gradient(y - step, y + step, sand, i % 2 ? rose : sand, shade), 1)
      c.save()
      c.clip()
      // The slip face folds away from the sun. Wind ripples trace its shoulder.
      const lip = peak - width * 0.13
      const bend = between(0.08, 0.72) * width
      c.beginPath()
      c.moveTo(lip, crest(lip) - 3)
      c.bezierCurveTo(lip + bend * 0.6, y, lip - bend * 2, y - 22, lip - bend * 3, y + step * 1.5)
      c.lineTo(w, y + step * 1.5)
      c.lineTo(w, y - step)
      c.lineTo(lip, y - step)
      fill(gradient(y - step, y + step, rose, shade, rose), 0.73)
      if (!preview) {
        c.beginPath()
        c.moveTo(lip, crest(lip) - 3)
        c.bezierCurveTo(lip + bend * 0.6, y, lip - bend * 2, y - 22, lip - bend * 3, y + step * 1.5)
        const sheen = gradient(crest(lip), y + step, gold, gold + '00')
        stroke(sheen, 0.22, 10)
        stroke(sheen, 0.88, 1.8)
      }
      for (let j = 0; j < 21; j++) {
        const depth = (j / 20) ** 1.36
        const ripple = new Path2D()
        for (let x = 0; x <= w + 6; x += 6) {
          const offset = 1 + depth * step * (0.93 + 0.37 * sin(x * 0.009 + i))
          ripple.lineTo(x, crest(x + 104 * depth) + offset)
        }
        c.strokeStyle = gold
        c.globalAlpha = j ? 0.34 * (1 - depth) : 0.94
        c.lineWidth = j ? 0.9 : 2.6
        c.stroke(ripple)
        if (j > 0 && c.canvas.width >= 400) {
          c.save()
          c.translate(0, 1.5)
          c.strokeStyle = shade
          c.globalAlpha = 0.26 * (1 - depth)
          c.stroke(ripple)
          c.restore()
        }
      }
      c.restore()
      for (let j = 0; j < 35; j++) {
        const u = lip + 90 * sin(j * 2.47)
        const v = crest(u) - (j % 7) * 2.5
        line(u, v, 22 + 8 * sin(j), -4, gold, 0.16, 0.9)
      }
      for (let j = 0; j < 128; j++) {
        const x = lip + between(-222, 202)
        const py = crest(x) - 35 * rand() ** 3
        line(x, py, between(0.8, 4), -0.43, gold, between(0.12, 0.78), between(0.6, 1.8))
      }
    }
  } else if (style === 9 || style === 11) {
    // Clip a small neighbourhood of the jittered lattice to bisectors.
    // The resulting cells share an edge exactly; the ice leaves open channels.
    const ice = style === 11
    const ink = ice ? tone('#6689af', '#19486b') : tone('#5b9394', '#407a78')
    const pearl = ice ? tone('#eeffff', '#d4e6e6') : tone('#edffec', '#d4e6d3')
    wash(tone('#daf1ec', '#10393f'), ink, tone('#b7e0dc', '#13273f'))
    const seam = ice ? tone('#367693', '#06223d') : tone('#347675', '#133b41')
    const gilt = tone('#ba8444', '#e5bf83')
    mist(225, h * 0.27, 545, pearl, 0.36)
    mist(895, h * 0.79, 560, seam, 0.52)
    if (ice) {
      // Fragments and ripples are submerged behind the larger drifting plates.
      for (let n = 0; n < 520 * area; n++) {
        const x = rand() * w,
          y = rand() * h,
          r = between(1, 6)
        ellipse(x, y, r, r * 0.5, pearl, between(0.14, 0.71), sin(y * 0.02))
        if (n % 4 === 0) line(x + 6, y, r * 5, -2, pearl, 0.23, 1)
      }
    }
    const pitch = ice ? 162 : 106
    const site = (x: number, y: number) => ({
      x: (x + rand() * 0.86) * pitch,
      y: (y + rand() * 0.86) * pitch,
    })
    const grid = Array.from({ length: Math.ceil(h / pitch) + 6 }, (_, j) =>
      Array.from({ length: Math.ceil(w / pitch) + 6 }, (_, i) => site(i - 3, j - 3)),
    )
    for (let j = 2; j < grid.length - 2; j++)
      for (let i = 2; i < grid[j].length - 2; i++) {
        const p = grid[j][i],
          r = pitch * 1.6
        let pts = [
          [-r, -r],
          [r, -r],
          [r, r],
          [-r, r],
        ]
        for (let a = j - 2; a <= j + 2; a++)
          for (let b = i - 2; b <= i + 2; b++) {
            const q = grid[a][b],
              dx = q.x - p.x,
              dy = q.y - p.y
            if (p === q) continue
            const side = ([x, y]: number[]) => x * dx + y * dy - (dx * dx + dy * dy) * 0.5
            const cut: number[][] = []
            for (let k = 0; k < pts.length; k++) {
              const v = pts[k],
                u = pts[(k + 1) % pts.length],
                f = side(v),
                g = side(u)
              if (f <= 0) cut.push(v)
              if (f > 0 !== g > 0)
                cut.push([v[0] + ((u[0] - v[0]) * f) / (f - g), v[1] + ((u[1] - v[1]) * f) / (f - g)])
            }
            pts = cut
          }
        const scale = ice ? (rand() < 0.18 ? between(0.16, 0.36) : between(0.55, 0.94)) : 1
        const cell = (drop: number) => {
          c.beginPath()
          for (const [x, y] of pts) c.lineTo(p.x + x * scale, p.y + y * scale + drop)
          c.closePath()
        }
        if (ice) {
          cell(19 * scale)
          fill(seam, 0.58)
          // Join the underside to the visible rim along the actual lower edges.
          for (let k = 0; k < pts.length; k++) {
            const [a, b] = pts[k], [u, v] = pts[(k + 1) % pts.length]
            if (u >= a) continue
            const x = p.x + a * scale, y = p.y + b * scale
            const right = p.x + u * scale, bottom = p.y + v * scale
            const thickness = 13 * scale
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(right, bottom)
            c.lineTo(right, bottom + thickness)
            c.lineTo(x, y + thickness)
            c.closePath()
            fill(v < b ? tone('#70cad3', '#56b0b9') : ink, 0.94)
            stroke(pearl, 0.44, 1.2)
          }
        }
        cell(0)
        fill(
          gradient(
            p.y - pitch * 0.6,
            p.y + pitch * 0.55,
            pearl,
            ice ? tone('#8fcdfb', '#76b3e1') : tone('#9dd7b5', '#83bd9c'),
          ),
          (dark ? 0.35 : 0.85) * between(0.52, 1),
        )
        stroke(ice ? pearl : ink, ice ? 0.47 : 0.55, ice ? 2 : 1.7)
        if (ice) {
          for (let k = 0; k < pts.length; k++) {
            const [a, b] = pts[k],
              [u, v] = pts[(k + 1) % pts.length]
            const x = p.x + a * scale,
              y = p.y + b * scale
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(p.x + u * scale, p.y + v * scale)
            c.lineTo(p.x + (a + u) * scale * 0.28, p.y + (b + v) * scale * 0.28)
            fill(b + v < 0 ? pearl : seam, between(0.11, 0.36))
            line(x, y, (u - a) * scale, (v - b) * scale, pearl, 0.68, 1.6)
          }
          if (scale > 0.5 && c.canvas.width >= 400) {
            cell(0)
            c.save()
            c.clip()
            // Hairline stress fractures follow the bevel and fork toward the centre.
            const [dx, dy] = pts[(i + j) % pts.length]
            const x = p.x + dx * scale, y = p.y + dy * scale
            const u = p.x + dx * scale * 0.59, v = p.y + dy * scale * 0.59
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(u - 7, v + 5)
            c.lineTo(u, v)
            c.lineTo(p.x + 9, p.y + 3)
            c.moveTo(u, v)
            c.lineTo(u + dy * 0.13, v - dx * 0.13)
            stroke(pearl, 0.51, 1.15)
            if (!preview) {
              // Air trapped under the ice has a shaded lower edge.
              for (let n = 1; n <= 5; n++) {
                const bx = p.x + n * 3.8, by = p.y + 14 * sin(n * 2.1 + i)
                const r = 1.1 + n * 0.58
                ellipse(bx, by, r, r * 0.74, seam, 0.47)
                stroke(pearl, 0.58, 0.87)
                ellipse(bx - r * 0.28, by - r * 0.26, r * 0.4, r * 0.22, pearl, 0.9)
              }
            }
            cell(0)
            stroke(pearl, 0.19, 8)
            c.restore()
          }
          for (let n = 0; n < 13; n++) {
            const [a, b] = pts[n % pts.length],
              t = between(0.14, 0.85) * scale
            ellipse(p.x + a * t, p.y + b * t, between(1, 6), 1.3, pearl, rand() * 0.65, -0.4)
          }
        } else {
          if (c.canvas.width >= 400) {
            // A rim of pooled pigment beneath the glaze, constrained to this cell.
            c.save()
            c.clip()
            stroke(seam, 0.21, 7)
            const gleam = c.createLinearGradient(p.x - 42, p.y - 42, p.x + 42, p.y + 42)
            gleam.addColorStop(0, pearl + '00')
            gleam.addColorStop(0.34, pearl)
            gleam.addColorStop(0.58, pearl + '00')
            fill(gleam, 0.12)
            c.restore()
          }
          // Inset the highlight toward the cell centre, even along vertical seams.
          c.beginPath()
          for (const [dx, dy] of pts) c.lineTo(p.x + dx * 0.955, p.y + dy * 0.955)
          c.closePath()
          stroke(pearl, 0.56, 0.85)
          // Fine secondary fractures run between points on the fired glaze.
          const [a, b] = pts[0],
            [u, v] = pts[Math.floor(pts.length / 2)]
          const x = p.x + (a + u) * 0.26,
            y = p.y + (b + v) * 0.18
          c.beginPath()
          c.moveTo(p.x + a, p.y + b)
          c.lineTo(x, y)
          c.lineTo(p.x + u, p.y + v)
          c.moveTo(x, y)
          c.lineTo(p.x + pts[1][0], p.y + pts[1][1])
          stroke(seam, 0.36, 0.9)
          if (rand() < 0.15) {
            cell(0)
            stroke(gilt, 0.61, 1.7)
            if (!preview) {
              const metal = gradient(p.y - pitch * 0.5, p.y + pitch * 0.5, gilt, pearl, gilt, pearl, gilt)
              stroke(metal, 0.86, 2.9)
              for (const [dx, dy] of pts) {
                ellipse(p.x + dx, p.y + dy, 2.7, 2.1, gilt, 0.97)
                ellipse(p.x + dx - 0.6, p.y + dy - 0.6, 1.3, 0.76, pearl, 0.96)
              }
            }
            ellipse(p.x + a, p.y + b, 3, 2, gilt, 0.85)
          }
          for (let n = 0; n < 7; n++) {
            const r = between(0.5, 2.1)
            ellipse(p.x + between(-28, 28), p.y + between(-28, 28), r, r, pearl, 0.36)
          }
        }
      }
    if (!ice) {
      mist(348, h * 0.31, 275, pearl, 0.34)
      mist(716, h * 0.83, 438, ink, 0.31)
    }
  } else if (style === 10) {
    wash(tone('#bed9e9', '#132335'), tone('#e0deee', '#2f2643'), tone('#9fc1db', '#0e1b2c'))
    const gleam = tone('#ffffff', '#e6f6ff')
    const shade = tone('#294368', '#061529')
    for (let n = 0; n < 16; n++) {
      const x = rand() * w,
        y = rand() * h * 0.66,
        r = between(20, 96)
      c.globalAlpha = between(0.1, 0.27)
      c.fillStyle = gradient(y, h, shade + '00', shade, shade + '00')
      c.fillRect(x, y, r, h - y)
    }
    for (let i = 0; i < 60 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = between(8, 77)
      const hue = [
        tone('#fffcef', '#e6e3d5'),
        tone('#7acdff', '#60b3e6'),
        tone('#ffae83', '#e69569'),
        tone('#fe758e', '#e55c74'),
      ][i % 4]
      mist(x, y, r * 2, hue, 0.25)
      const lens = c.createRadialGradient(x, y, 0, x, y, r)
      lens.addColorStop(0, hue + '91')
      lens.addColorStop(0.83, hue + 'd6')
      lens.addColorStop(1, hue + '00')
      ellipse(x, y, r, r, lens, dark ? 0.23 : 0.45)
      stroke(hue, 0.32, 1.1)
      if (!preview && r > 38) {
        c.beginPath()
        c.arc(x, y, r * 0.91, PI * 1.04, PI * 1.68)
        stroke(gleam, 0.21, 1.4)
        mist(x + 0.4 * r, y + 0.32 * r, 0.64 * r, hue, 0.31)
      }
    }
    for (let i = 0; i < 240 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        l = between(12, 98)
      if (i % 3 === 0)
        line(x, y, l * Math.tan(0.31), -l, gradient(y - l, y, gleam + '00', gleam), 0.42, between(0.6, 2.1))
      const r = i % 11 === 0 ? between(11, 19) : between(1.5, 8)
      ellipse(x + r * 0.08, y + r * 0.16, r * 0.9, r * 1.19, shade, 0.28, 0.31)
      ellipse(x, y, r * 0.82, r * 1.15, gradient(y - r, y + r, shade, shade + '24', gleam), 0.72, 0.31)
      ellipse(x - r * 0.25, y - r * 0.67, r * 0.32, r * 0.19, tone('#ffffff', '#e6e6e6'), 0.8, -0.4)
      if (r > 6) {
        // The glass inverts the city lights inside each larger drop.
        if (c.canvas.width >= 400) {
          c.save()
          c.beginPath()
          c.ellipse(x, y, r * 0.8, r * 1.12, 0.31, 0, tau)
          c.clip()
          const reflection = i % 2 ? tone('#ff958e', '#ff9ab2') : tone('#77d6fc', '#7ad8ff')
          mist(x - r * 0.38, y + r * 0.33, r * 0.88, reflection, 0.64)
          c.beginPath()
          c.moveTo(x - r, y + r * 0.19)
          c.quadraticCurveTo(x, y - r * 0.36, x + r, y + r * 0.04)
          stroke(shade, 0.46, r * 0.14)
          stroke(gleam, 0.38, 0.75)
          c.restore()
        }
        c.beginPath()
        c.ellipse(x, y, r * 0.69, r, 0.31, 0.18, 1.64)
        stroke(gleam, 0.69, 1.2)
        c.beginPath()
        c.ellipse(x, y, r * 0.75, r * 1.07, 0.31, PI, PI * 1.47)
        stroke(gleam, 0.57, 1.1)
        ellipse(x + r * 0.29, y - r * 0.56, r * 0.09, r * 0.09, gleam, 0.85)
        for (let n = 0; n < 4; n++) {
          const d = between(1, 2.5)
          ellipse(x + between(-19, 19), y - between(16, 44), d, d * 1.18, gleam, 0.38)
        }
      }
    }
  } else if (style === 12) {
    wash(tone('#a4dbd7', '#15404c'), tone('#d4d2ec', '#323256'), tone('#a5cdde', '#17374b'))
    const glint = tone('#fff7cf', '#e8debc')
    mist(365, h * 0.4, 401, glint, 0.32)
    mist(846, h * 0.75, 434, tone('#277671', '#002434'), 0.58)
    const brush = [
      tone('#c6e2f5', '#adc9dc'),
      tone('#77b4bf', '#5e9ba6'),
      tone('#feedc5', '#e5d4ac'),
      tone('#e1b5e6', '#c89ccc'),
      tone('#adeacb', '#94d1b1'),
    ]
    for (let i = 0; i < 1500 * area; i++) {
      ellipse(
        rand() * w,
        rand() * h,
        between(5, 54),
        between(1, 7),
        brush[i % 5],
        between(0.08, 0.31),
        between(-0.16, 0.16),
      )
    }
    const flowers: number[][] = []
    for (let i = 0; i < 21 * area; i++) {
      const y = ((i + rand()) * h) / Math.ceil(21 * area)
      const x = 508 + sin(y * 0.013 + sin(i * 3.7) * 0.93) * 257 + between(-223, 223)
      const r = between(39, 92) * (0.76 + (y * 0.54) / h)
      const bloom = i % 4 === 2
      if (bloom) {
        for (let n = 1; n <= 3; n++) {
          const radius = r * (1.3 + n * 0.43)
          c.beginPath()
          c.ellipse(x, y, radius, radius * 0.37, -0.045, -0.32 * n, 2.22 + n * 0.39)
          stroke(glint, 0.64 - n * 0.12, 2)
        }
      }
      ellipse(x + 4, y + 8, r, r * 0.48, tone('#25565e', '#0c3c44'), 0.29)
      const notch = between(0, tau),
        tilt = between(-0.23, 0.21)
      c.save()
      c.translate(x, y)
      c.rotate(tilt)
      c.scale(1, 0.46)
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, r, notch + 0.34, notch + tau)
      c.closePath()
      fill(
        gradient(
          -r,
          r,
          tone('#cce587', '#b0ce82'),
          tone('#72ae77', '#42815e'),
          tone('#308576', '#176b5d'),
        ),
        0.93,
      )
      stroke(tone('#e1f7aa', '#c8dd90'), 0.75, 1.4)
      for (let a = notch + 0.55; a < notch + tau; a += 0.41) {
        line(0, 0, cos(a) * r * 0.94, sin(a) * r * 0.94, glint, 0.42, 1.5)
        if (c.canvas.width >= 400 && r > 45) {
          c.beginPath()
          for (const t of [0.41, 0.61, 0.76]) {
            c.moveTo(cos(a) * r * t, sin(a) * r * t)
            c.lineTo(cos(a - 0.15) * r * (t + 0.15), sin(a - 0.15) * r * (t + 0.15))
          }
          stroke(glint, 0.33, 1.1)
        }
        const d = between(0.38, 0.75) * r
        if (rand() < 0.23) {
          const u = cos(a) * d, v = sin(a) * d
          ellipse(u + 0.7, v + 2, 2.9, 5.8, tone('#174d51', '#0c2535'), 0.56)
          ellipse(u, v, 2.5, 5, glint, 0.72)
          ellipse(u - 1, v - 2, 1.1, 2, glint, 1)
        }
      }
      c.restore()
      if (bloom) flowers.push([x, y, r])
    }
    // Blossoms stand above the water, even where two floating leaves overlap.
    for (const [x, y, r] of flowers) {
      const petal = tone('#ed7ca6', '#d76e9d')
      const tip = tone('#fffdf3', '#ffebeb')
      if (!preview) {
        ellipse(x, y + r * 0.08, r * 0.71, r * 0.16, tone('#473340', '#190f23'), 0.28)
        for (let n = -2; n <= 2; n++) {
          c.save()
          c.translate(x, y)
          c.rotate(n * 0.51)
          const len = r * (0.29 + 0.054 * Math.abs(n))
          c.beginPath()
          c.moveTo(0, 0)
          c.quadraticCurveTo(-r * 0.32, len * 0.63, 0, len)
          c.quadraticCurveTo(r * 0.32, len * 0.5, 0, 0)
          fill(gradient(0, len, petal, tip), 0.94)
          stroke(tip, 0.84, 1.2)
          c.restore()
        }
      }
      for (let j = 0; j < 15; j++) {
        const a = j < 9 ? (j - 4) * 0.39 : (j - 11.5) * 0.47
        const len = r * between(0.83, 1.05) * (j < 9 ? 1 : 0.63)
        c.save()
        c.translate(x, y)
        c.rotate(a)
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(-len * 0.38, -len * 0.5, 0, -len)
        c.quadraticCurveTo(len * 0.42, -len * 0.31, 0, 0)
        fill(gradient(-len, 0, tip, j % 2 ? tip : tone('#ffcbdd', '#e8adbd'), petal), 0.96)
        stroke(tip, 0.88, 1.2)
        if (c.canvas.width >= 400) {
          c.beginPath()
          for (let rib = -2; rib <= 2; rib++) {
            c.moveTo(0, 0)
            c.quadraticCurveTo(len * rib * 0.145, -len * 0.47, 0, -len)
          }
          stroke(gradient(-len, 0, petal, tip, petal), 0.42, 0.86)
        }
        c.restore()
      }
      ellipse(x, y, r * 0.15, r * 0.065, tone('#ffd87e', '#e6bf65'), 0.9)
      for (let j = 0; j < 11; j++) {
        const dx = between(-0.18, 0.18) * r, dy = between(-0.18, -0.04) * r
        line(x, y, dx, dy, glint, 0.91, 2)
        ellipse(x + dx, y + dy, 2.1, 2.7, tone('#f8b641', '#ffcf79'), 1)
      }
    }
  } else if (style === 13) {
    wash(tone('#b6b6eb', '#121530'), tone('#f8c5d4', '#452449'), tone('#9dc7f1', '#0e2843'))
    const beacon = tone('#fff1d2', '#ffdfa0')
    const truss = tone('#505c92', '#0d162d')
    stars(horizon)
    moon(653, horizon * 0.48, min(115, horizon * 0.42), tone('#ff81aa', '#e66891'))
    for (let n = 0; n < 12; n++) {
      const y = between(horizon * 0.37, horizon * 0.85)
      line(515, y, between(172, 320), 0, tone('#c676ac', '#722753'), 0.32, between(1, 5))
    }
    water(horizon, 650, tone('#98b7e5', '#111732'), tone('#ffd4f6', '#e6badd'))
    for (let layer = 0; layer < 3; layer++) {
      for (let x = -10; x < w;) {
        const width = between(18, 61)
        const height =
          (0.14 + 0.54 * Math.abs(x / w - 0.65) + 0.25 * rand()) *
          min(490, horizon) *
          (0.99 - layer * 0.18)
        const y = horizon - height
        const hue = rand() < 0.5 ? tone('#4cf3ff', '#32dae6') : tone('#ff74a7', '#e65a8d')
        if (height > 85 && rand() < 0.48) {
          const top = y - between(11, 37),
            mid = x + width / 2
          line(mid, y, 0, top - y, truss, 0.8, 2)
          line(mid, y, 0, -9, truss, 0.8, width * 0.48)
          mist(mid, top, 11, hue, 0.7)
          ellipse(mid, top, 1.8, 1.8, beacon, 0.95)
        }
        c.globalAlpha = 0.9
        c.fillStyle = gradient(y, horizon, tone('#878bc2', '#0e132a'), tone('#b9c8ea', '#2f3357'))
        c.fillRect(x, y, width, height)
        line(x, y, width, 0, hue, 0.83, 2.2)
        if (rand() < 0.4) line(x + 3, y, 0, height, hue, 0.85, 1.6)
        for (let a = x + 6; a < x + width - 4; a += 8)
          for (let b = y + 9; b < horizon - 5; b += 10) {
            if (rand() < 0.42) line(a, b, 3, 0, rand() < 0.5 ? hue : tone('#ffebb5', '#e6d29c'), 0.72, 2)
          }
        if (layer === 2) {
          const end = between(horizon + 60, h)
          // Break reflections into ripples instead of solid columns.
          c.beginPath()
          for (let j = 0; j < 36; j++) {
            const t = j / 36
            const u = x + width * (0.5 + 0.22 * sin(j * 49 + x))
            const v = horizon + (end - horizon) * t
            const span = width * (0.24 + 0.21 * cos(j * 7.5 + x))
            c.moveTo(u - span, v)
            c.lineTo(u + span, v)
          }
          stroke(gradient(horizon, end, hue, hue + '00'), 0.38, 2.5)
          for (let i = 0; i < 32; i++)
            line(x + rand() * width, between(horizon, end), between(3, 18), 0, hue, 0.47, 1.4)
        }
        x += width + between(1, 6)
      }
    }
    // Suspension lights and their reflections break across the harbour.
    const deck = horizon + 13
    for (const x of [175, 551, 927]) {
      line(x, deck + 14, 0, -122, truss, 1, 9)
      line(x + 4, deck, 0, -109, beacon, 0.84, 2)
      mist(x, deck - 108, 20, beacon, 0.56)
    }
    const cable = (x: number) => deck - 11 - 87 * cos(((x - 175) * PI) / 376) ** 2
    c.beginPath()
    for (let x = 0; x <= w; x += 2) c.lineTo(x, cable(x))
    stroke(beacon, 0.8, 2.4)
    for (let x = -13; x < w; x += 8) {
      const y = cable(x)
      line(x, y, 0, deck - y, truss, 0.88, 1.6)
      ellipse(x, y, 1.8, 1.8, beacon, 0.98)
    }
    line(0, deck, w, 0, truss, 1, 8)
    line(0, deck - 4, w, 0, beacon, 0.93, 2)
    if (!preview) {
      for (let x = 16; x < w; x += 64) {
        const lamp = x % 128 === 16 ? beacon : tone('#ff5878', '#ff6688')
        line(x, deck - 6, 12, 0, lamp, 0.98, 2.5)
        mist(x + 12, deck - 6, 16, lamp, 0.78)
        for (let i = 0; i < 9; i++)
          line(x + 6 * sin(x + i), deck + 8 + i * 3.3, 7 + i, 0, lamp, 0.52 - i * 0.05, 1.6)
      }
    }
    for (const x of [175, 551, 927]) {
      line(x - 12, deck + 15, 24, 0, truss, 1, 5)
      for (let j = 0; j < 14; j++)
        line(x - 12 + 7 * sin(j * 21), deck + 19 + j * 4, 19, 0, beacon, 0.58 - j * 0.04, 1.7)
    }
    if (c.canvas.width >= 400) {
      for (let x = 3; x < w; x += 18) {
        line(x, deck - 4, 0, -4, truss, 1, 1.2)
        ellipse(x, deck - 8, 1.4, 1.4, beacon, 0.92)
      }
    }
    for (let i = 0; i < 480 * area; i++) {
      const t = rand(),
        x = 650 + (rand() + rand() - 1) * (95 + 334 * t)
      const y = deck + 12 + t * (h - deck)
      line(
        x,
        y,
        between(1, 9) + 19 * t,
        0,
        i % 3 ? tone('#ff7ca8', '#f565a0') : beacon,
        between(0.12, 0.61) * (1 - 0.77 * t),
        between(1, 3),
      )
    }
    for (const [x, t, r] of [
      [815, 0.26, 28],
      [232, 0.69, 61],
      [151, 0.43, 18],
    ]) {
      const y = deck + t * (h - deck)
      line(x, y, 0, -r * 1.75, truss, 0.92, 2)
      c.beginPath()
      c.moveTo(x + 3, y - r * 1.68)
      c.quadraticCurveTo(x + r * 0.5, y - r, x + r * 0.78, y - r * 0.16)
      c.lineTo(x + 3, y - r * 0.26)
      fill(gradient(y - r * 1.68, y, beacon, tone('#b65a89', '#ce74a8')), 0.96)
      stroke(dark ? beacon : truss, 0.68, 1.6)
      if (c.canvas.width >= 400) {
        c.save()
        c.clip()
        for (let j = 1; j < 6; j++) {
          c.beginPath()
          c.moveTo(x, y - r * (0.22 + j * 0.24))
          c.quadraticCurveTo(x + 0.33 * r, y - r * (0.13 + j * 0.24), x + r, y - r * (0.22 + j * 0.24))
          stroke(beacon, 0.65, 1.2)
        }
        c.restore()
      }
      c.beginPath()
      c.moveTo(x - 2, y - r * 1.43)
      c.lineTo(x - r * 0.65, y - r * 0.15)
      c.lineTo(x - 2, y - r * 0.23)
      c.closePath()
      fill(gradient(y - r, y, beacon, tone('#8a97dc', '#7492cc')), 0.86)
      stroke(truss, 0.67, 1.1)
      c.beginPath()
      c.moveTo(x - r, y - r * 0.09)
      c.lineTo(x + r, y - r * 0.09)
      c.lineTo(x + r * 0.72, y + r * 0.11)
      c.lineTo(x - r * 0.81, y + r * 0.11)
      fill(truss, 0.98)
      line(x - r, y - r * 0.09, 2 * r, 0, beacon, 0.79, 1.5)
      mist(x - r * 0.44, y, r * 0.59, beacon, 0.36)
      line(x - r * 0.68, y, r * 0.41, 0, beacon, 0.98, 3)
      for (let i = 0; i < 15; i++)
        line(x + between(-r, r * 0.6), y + between(0.16, 1.2) * r, r * 0.44, 0, beacon, 0.37, 1.4)
    }
  } else if (style === 14) {
    wash(tone('#fbf9dc', '#102a2f'), tone('#d0eace', '#1f443a'), tone('#b6dcc5', '#152931'))
    const sun = tone('#fffdd2', '#ddd778')
    const leaf = tone('#8fb270', '#6a9455')
    for (let i = 0; i < 21; i++) {
      line(
        rand() * w,
        0,
        between(-0.16, 0.16) * h,
        h,
        tone('#598961', '#061723'),
        between(0.05, 0.23),
        between(6, 32),
      )
    }
    mist(715, h * 0.24, 392, sun, dark ? 0.24 : 0.78)
    for (let i = 0; i < 9; i++) {
      const a = between(560, 911),
        b = a - h * between(0.46, 0.89)
      c.beginPath()
      c.moveTo(a, 0)
      c.lineTo(a + between(4, 37), 0)
      c.lineTo(b + between(32, 184), h)
      c.lineTo(b, h)
      fill(gradient(0, h, sun, sun + '00'), dark ? 0.08 : 0.32)
    }
    for (let i = 0; i < 12; i++) {
      const x = (i % 2 ? 0.65 : 0) * w + rand() * 0.38 * w,
        slope = between(-0.17, 0.17),
        r = between(7, 13) + i * 1.8
      const trunk = tone('#579978', '#091f20')
      const lit = x < 560 ? 1 : -1
      // Extend the inclined culm beyond the frame so its butt caps never show.
      const shaft = (u: number, width: number, color: Color, opacity: number) =>
        line(x + lit * u * r - r * slope, -r, (h + 2 * r) * slope, h + 2 * r, color, opacity, width * r)
      const highlight = c.createLinearGradient(x - lit * r / 2, 0, x + lit * r / 2, -lit * r * slope)
      highlight.addColorStop(0, tone('#236357', '#031720'))
      highlight.addColorStop(0.63, trunk)
      highlight.addColorStop(1, leaf)
      shaft(0, 1, highlight, 0.33 + i * 0.045)
      shaft(0.42, 0.066, sun, 0.39)
      if (c.canvas.width >= 400 && r > 15) {
        for (let k = -3; k <= 3; k++) shaft(k * 0.117, 0.024, k % 2 ? leaf : sun, 0.17)
      }
      for (let y = between(10, 180); y < h; y += between(156, 298)) {
        const left = x + slope * y,
          side = rand() < 0.5 ? -1 : 1
        c.save()
        c.translate(left, y)
        c.rotate(-Math.atan(slope))
        ellipse(0, 0, r * 0.61, 4.4, trunk, 0.93)
        c.beginPath()
        c.ellipse(0, -0.8, r * 0.59, 3.4, 0, PI, tau)
        stroke(tone('#eaf1b2', '#d1d798'), 0.74, 1.9)
        ellipse(lit * r * 0.37, -2, r * 0.11, 2, sun, 0.72)
        c.restore()
        const span = between(118, 221),
          rise = between(49, 133)
        c.beginPath()
        c.moveTo(left, y)
        c.quadraticCurveTo(left + side * span * 0.5, y - rise, left + side * span, y - rise)
        stroke(trunk, 0.64, 2.6)
        for (let j = 0; j < 9; j++) {
          const t = 0.28 + j * 0.09
          const angle = (j % 2 ? 1 : -1) * between(0.27, 1.23) - (1 - t) * 0.43
          const reach = between(41, 108)
          const a = left + side * span * t,
            b = y - rise * (2 * t - t * t)
          const dx = side * cos(angle) * reach,
            dy = sin(angle) * reach
          const bend = between(5, 18)
          c.beginPath()
          c.moveTo(a, b)
          c.quadraticCurveTo(
            a + dx * 0.5 + side * dy * 0.16,
            b + dy * 0.5 - bend - side * dx * 0.16,
            a + dx,
            b + dy,
          )
          c.quadraticCurveTo(
            a + dx * 0.5 - side * dy * 0.16,
            b + dy * 0.5 - bend + side * dx * 0.16,
            a,
            b,
          )
          fill(j % 3 ? trunk : leaf, between(0.54, 0.94))
          if (!preview && reach > 61) {
            c.beginPath()
            c.moveTo(a, b)
            c.quadraticCurveTo(a + dx * 0.5 + side * dy * 0.16,
              b + dy * 0.5 - bend - side * dx * 0.16, a + dx, b + dy)
            c.quadraticCurveTo(a + dx * 0.5, b + dy * 0.5 - bend, a, b)
            fill(sun, 0.23)
          }
          c.beginPath()
          c.moveTo(a, b)
          c.quadraticCurveTo(a + dx * 0.5, b + dy * 0.5 - bend, a + dx, b + dy)
          stroke(sun, 0.38, 0.93)
        }
      }
    }
    for (let i = 0; i < 137 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = between(0.8, 3)
      if (i % 7 === 0) mist(x, y, r * 10, sun, 0.38)
      ellipse(x, y, r, r, sun, between(0.24, 0.91))
    }
  } else {
    wash(tone('#bfcef8', '#0e1629'), tone('#f4d9ed', '#473255'), tone('#c6ddfb', '#1d3861'))
    stars(h * 0.72)
    const moonY = horizon * 0.54,
      moonR = 94 * unit
    const halo = tone('#ffebcb', '#f3d8aa')
    moon(700, moonY, moonR, tone('#fceac5', '#e3d1ac'))
    for (let i = 0; i < 38; i++) {
      const a = rand() * tau,
        d = Math.sqrt(rand()) * moonR * 0.76,
        r = between(1, 15) * unit
      const x = 700 + cos(a) * d, y = moonY + sin(a) * d
      ellipse(x, y, r, r * 0.88, tone('#c89c83', '#926e77'), 0.14)
      if (r > 5) {
        c.beginPath()
        c.ellipse(x, y, r, r * 0.88, 0, 0.23, 2.27)
        stroke(halo, 0.43, 1.1)
      }
    }
    for (const k of [1.11, 1.28, 1.58]) {
      c.beginPath()
      c.arc(700, moonY, moonR * k, 0, tau)
      stroke(halo, 0.23, 1.2)
    }
    for (let i = 0; i < 12; i++) {
      const x = between(318, 935),
        y = moonY + between(0.28, 1.44) * moonR
      ellipse(x, y, between(33, 182), between(1, 6), halo, between(0.07, 0.24), -0.048)
    }
    const rows = max(2, Math.ceil(h / 225))
    if (!preview) {
      for (const [x, y, len] of [[366, moonY * 0.44, 138], [167, moonY * 0.81, 67]]) {
        const tail = c.createLinearGradient(x, y, x - len, y + len * 0.41)
        tail.addColorStop(0, halo + '00')
        tail.addColorStop(1, halo)
        line(x, y, -len, len * 0.41, tail, 0.84, 1.7)
        mist(x - len, y + len * 0.41, 14, halo, 0.79)
        ellipse(x - len, y + len * 0.41, 2.4, 2.4, halo, 1)
      }
    }
    for (let i = 0; i < rows; i++) {
      const y = max(moonY + moonR * 1.6, (1.41 * h) / rows) + (i * 0.91 * h) / rows
      const phase = i * 2.33
      const edge = tone('#fff9ee', '#9b8fb5')
      const body = tone('#a5bce7', '#243357')
      // A single scalloped skyline per bank keeps the lower clouds in shade.
      const crest = (x: number) => y + sin(x * 0.006 + phase) * 68 + cos(x * 0.019 + phase) * 31
      for (let j = 0; j < 12; j++) {
        const x = ((j + rand()) * w) / 12
        mist(x, crest(x), between(72, 126), edge, 0.37)
      }
      c.beginPath()
      c.moveTo(-130, y)
      for (let x = -130; x < 1100;) {
        const next = x + between(29, 166)
        const ridge = min(crest(x), crest(next)) - between(6, 49)
        c.bezierCurveTo(x + 4, ridge, next - 14, ridge, next, crest(next))
        x = next
      }
      const rim = c.createLinearGradient(0, 0, w, 0)
      rim.addColorStop(0, edge + '22')
      rim.addColorStop(0.7, halo)
      rim.addColorStop(1, edge + '42')
      // Stroke only the scalloped edge, never the horizontal fill closure.
      stroke(rim, 0.24 / (1 + i * 0.48), 10.5)
      stroke(rim, 0.96 / (1 + i * 0.48), 2.1)
      c.lineTo(1200, y + 270)
      c.lineTo(-130, y + 270)
      fill(gradient(y - 125, y + 260, edge, body, body + '00'), 0.88)
      // Let the soft inner glow taper away above the ridge without a path clip.
      for (let j = 0; j < 13; j++) {
        const x = ((j + rand()) * w) / 13,
          r = between(18, 69),
          top = crest(x) + r
        const glow = c.createRadialGradient(x, top, r * 0.39, x, top, r)
        glow.addColorStop(0, body + '00')
        glow.addColorStop(0.88, edge)
        glow.addColorStop(1, edge + '00')
        c.beginPath()
        c.arc(x, top, r, PI, tau)
        fill(glow, between(0.08, 0.26))
      }
      for (let j = 0; j < 24; j++) {
        const x = ((j + rand()) * w) / 24
        mist(x, crest(x) + between(28, 96), between(54, 117), j % 3 ? body : edge, 0.46)
      }
    }
  }
}

// Bound the square backing store independently of the glass renderer.
export function artworkPixels(side: number, dpr: number, limited: boolean, floor = 2.5) {
  const scale = Math.min(3, Math.max(floor, dpr * 1.25))
  const cap = limited ? 2560 : Math.min(3840, Math.max(3072, side * dpr))
  return Math.max(1, Math.round(Math.min(side * scale, cap)))
}

// Move the same square snapshot liquidGL samples. The reader is the only scroll owner.
export function createArtSurface(surface: HTMLElement, canvas: HTMLCanvasElement) {
  let width = 0
  let height = 0
  let still = true

  function position(reader: HTMLElement | null) {
    const vertical = reader ? Math.max(0, reader.scrollHeight - reader.clientHeight) : 0
    const horizontal = reader ? Math.max(0, reader.scrollWidth - reader.clientWidth) : 0
    const range = still ? 0 : vertical || horizontal
    const offset = reader ? (vertical ? reader.scrollTop : Math.abs(reader.scrollLeft)) : 0
    const progress = range ? Math.max(0, Math.min(1, offset / range)) : 0
    // Short pages traverse only part of the picture. Longer ones can reach the opposite edge.
    const y = Math.min(Math.max(0, width - height), range * 0.14) * progress
    const excess = Math.max(0, height - width)
    const pan = Math.min(excess, width * 0.14, range * 0.06)
    const x = excess / 2 + (progress - 0.5) * pan
    surface.style.top = -y + 'px'
    surface.style.left = -x + 'px'
  }

  // Resize the existing square immediately while the expensive repaint is debounced.
  function layout() {
    const zoom = surface.currentCSSZoom || 1
    width = innerWidth / zoom
    height = innerHeight / zoom
    const side = Math.max(1, width, height)
    surface.style.width = surface.style.height = side + 'px'
    return side
  }

  function paint(index: number, dark: boolean, tint: string, solid: string, reduced: boolean) {
    still = reduced || Boolean(solid)
    const side = layout()
    // Keep liquidGL's sampling budget stable when the background gets sharper.
    const resolution = Math.min(2, Math.sqrt(6_000_000) / side)
    const limited = 'deviceMemory' in navigator && Number(navigator.deviceMemory) <= 4
    const pixels = solid ? Math.round(side * resolution) : artworkPixels(side, window.devicePixelRatio || 1, limited)
    if (canvas.height !== pixels) canvas.height = pixels
    canvas.width = pixels
    const ctx = canvas.getContext('2d')
    if (!ctx) return resolution
    if (solid) {
      ctx.fillStyle = solid
      ctx.fillRect(0, 0, pixels, pixels)
      return resolution
    }
    const scene = Number.isInteger(index) && index >= 0 && index < artCount ? index : 0
    if (scene >= firstLandscape) {
      // Preserve the SVG aspect ratio and focal point in the visible viewport.
      still = true
      paintLandscape(ctx, scene, dark, tint, width * pixels / side, height * pixels / side)
      return resolution
    }
    // Keep liquidGL's square texture, but compose the whole height in portrait.
    // The 9% gutters cover the 7% pan on either side, including rounding.
    const size = Math.min(
      pixels,
      Math.max(Math.ceil(width * 1.18 * pixels / side), Math.ceil(pixels / 2.5)),
    )
    if (size === pixels) {
      drawArtwork(canvas, scene, dark, tint)
    } else {
      const print = document.createElement('canvas')
      print.width = size
      print.height = pixels
      drawArtwork(print, scene, dark, tint)
      const left = Math.floor((pixels - size) / 2)
      const right = left + size
      // Extend edge colours outside the pan range for refraction and live resizes.
      ctx.drawImage(print, 0, 0, 1, pixels, 0, 0, left, pixels)
      ctx.drawImage(print, size - 1, 0, 1, pixels, right, 0, pixels - right, pixels)
      ctx.drawImage(print, left, 0)
      print.width = 0
    }
    return resolution
  }
  return { paint, position, layout }
}
