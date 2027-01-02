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
]

export const artCount = artNames.length

export function shuffledArtwork() {
  const order = artNames.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function randomArtwork(previous: number) {
  const exclude = Number.isInteger(previous) && previous >= 0 && previous < artCount
  const pick = Math.floor(Math.random() * (artCount - Number(exclude)))
  return exclude && pick >= previous ? pick + 1 : pick
}

// Light and dark controls share a palette with the background's secondary hue.
export const artColors = [
  ['#1557ad', '#98c4ff', '#6860cc'],
  ['#00658c', '#81d4ff', '#00a5b1'],
  ['#206538', '#94e7a2', '#88a12c'],
  ['#00685c', '#68e2ce', '#248baa'],
  ['#8c5200', '#ffd080', '#dc8924'],
  ['#ab401c', '#ffb291', '#e57541'],
  ['#a51e54', '#ffabcb', '#ec6081'],
  ['#812590', '#e5acff', '#ab58d8'],
  ['#4932ad', '#bfafff', '#4a6bda'],
  ['#36455a', '#d0daeb', '#727b85'],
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

// A fixed, seamless grain breaks up colour banding without reading back the scene.
let grain: HTMLCanvasElement | undefined
function finishPaper(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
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
) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !canvas.width || !canvas.height) return
  const pigment = sceneColors(theme)
  const style = ((Math.trunc(index) % artCount) + artCount) % artCount
  const w = 1000
  const h = (w * canvas.height) / canvas.width
  const tau = Math.PI * 2
  ctx.save()
  ctx.globalAlpha = 1
  ctx.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0)
  if (style >= palettes.length) {
    paintScene(ctx, style, dark, w, h, pigment)
    ctx.restore()
    finishPaper(ctx)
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
      for (let j = -6; j <= 64; j++) {
        const t = j / 60 + 0.023 * Math.sin(j * 0.42)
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
          ctx.setLineDash([1, 9, 2, 5])
          ctx.lineWidth = 5
          ctx.strokeStyle = light
          ctx.stroke()
          ctx.setLineDash([])
        }
      }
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
        const vein = ctx.createLinearGradient(0, 0, reach, 0)
        vein.addColorStop(0, gilt)
        vein.addColorStop(0.48, light + '38')
        vein.addColorStop(0.91, light)
        vein.addColorStop(1, gold)
        ctx.strokeStyle = vein
        ctx.beginPath()
        for (let n = -11; n <= 11; n++) {
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(reach * 0.3, n * 6, reach * 0.62, n * 22, reach, -61 + n * 3)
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
        ctx.restore()
      }
      glow(ctx, 0, 0, 177, gold, 0.56)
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
    for (let k = 0; k < 11; k++) {
      const x = 460 + k * 26,
        y = sunY - 70 + Math.abs(k - 6) * 11 + sample() * 33
      const wing = 6 + sample() * 11
      ctx.beginPath()
      ctx.moveTo(x - wing, y - wing * 0.42)
      ctx.quadraticCurveTo(x - 3, y - wing * 0.56, x, y)
      ctx.quadraticCurveTo(x + 4, y - wing * 0.75, x + wing, y - wing * 0.6)
      ctx.strokeStyle = deep
      ctx.lineWidth = 2.4
      ctx.globalAlpha = 0.68
      ctx.stroke()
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
            trees.moveTo(x - s * 0.19, top + 4)
            trees.lineTo(x, top - s)
            trees.lineTo(x + s * 0.19, top + 4)
          }
        }
        ctx.lineTo(w, h)
        ctx.lineTo(0, h)
        ctx.closePath()
        ctx.globalAlpha = 0.56 + j * 0.12
        ctx.fillStyle = fog
        ctx.fill()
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
      ctx.translate(i % 2 ? 833 : 275, ((i + 0.43) * h) / (bands - 1))
      ctx.rotate(i % 2 ? 0.53 : -0.39)
      const tilt = Math.min(0.63, step / 1150)
      const radius = i % 2 ? 86 : 162
      glow(ctx, 0, 0, radius * 1.8, gold, 0.54)
      ctx.save()
      ctx.scale(1, tilt)
      for (let j = 0; j < 4; j++) {
        const r = 235 + 158 * j
        const sheen = ctx.createLinearGradient(-r, 0, r, 0)
        sheen.addColorStop(0, shadow)
        sheen.addColorStop(0.28, ink)
        sheen.addColorStop(0.5, light)
        sheen.addColorStop(0.76, j % 2 ? shadow : gold)
        sheen.addColorStop(1, ink)
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, tau)
        ctx.arc(0, 32, r - 100, tau, 0, true)
        ctx.closePath()
        ctx.globalAlpha = dark ? 0.29 : 0.52
        ctx.fillStyle = sheen
        ctx.fill('evenodd')
        for (const offset of [-59, -46, -23, 0, 9, 16, 38]) {
          ctx.beginPath()
          ctx.arc(0, 0, r + offset, 0, tau)
          ctx.lineWidth = offset ? 1.9 : 4
          ctx.strokeStyle = offset === 9 ? gilt : offset ? light : sheen
          ctx.globalAlpha = offset === 9 ? 0.83 : 0.5
          ctx.stroke()
        }
      }
      ctx.restore()
      const globe = ctx.createRadialGradient(-radius * 0.42, -radius * 0.76, 0, 0, 0, radius)
      globe.addColorStop(0, light)
      globe.addColorStop(0.26, gold)
      globe.addColorStop(0.58, shadow)
      globe.addColorStop(0.94, deep)
      globe.addColorStop(1, ink)
      ctx.fillStyle = globe
      ctx.globalAlpha = 0.95
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, tau)
      ctx.fill()
      ctx.strokeStyle = light
      ctx.stroke()
      ctx.clip()
      for (let k = 0; k < 40; k++) {
        ctx.beginPath()
        ctx.ellipse(0, radius * (sample() * 2 - 1.33), radius * 1.24, radius * 0.32, 0, 0, Math.PI)
        ctx.globalAlpha = sample() * 0.18
        ctx.lineWidth = sample() * 7
        ctx.strokeStyle = k % 2 ? gold : ink
        ctx.stroke()
      }
      ctx.scale(1, tilt)
      for (let k = 0; k < 6; k++) {
        ctx.beginPath()
        ctx.arc(0, 0, 178 + k * 17, 0, Math.PI)
        ctx.globalAlpha = k === 4 ? 0.8 : 0.36
        ctx.strokeStyle = k === 4 ? gilt : light
        ctx.lineWidth = k < 3 ? 16 : 3
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  ctx.restore()
  finishPaper(ctx)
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
        // Layered paper valleys
        wash(tone('#ffdfac', '#44356b'), cream)
        moon(306, depth * 0.5, 88, gold)
        birds(490, depth * 0.45)
        const layers = [
          tone('#f9ba91', '#874f75'),
          tone('#ea8d78', '#733d69'),
          coral,
          tone('#b14d64', '#4b2957'),
          tone('#843e65', '#291c43'),
          ink,
        ]
        layers.forEach((color, i) => {
          const y = depth * 0.82 + (i * (h - depth)) / 6
          ridge(y, 63, gradient(y - 58, y + 88, color, layers[i + 1] ?? ink), i * 1.85)
          stroke(cream, 0.57, 2)
        })
        break
      }
      case 21: {
        // Koi and ripples
        wash(tone('#c5f4e7', '#123748'), teal, tone('#3c7688', '#0c1835'))
        for (let i = 0; i < 13 * area; i++) {
          const x = rand() * w,
            y = rand() * h
          for (let j = 0; j < 3; j++) ring(x, y, 22 + 15 * j, white, 0.28 - 0.06 * j, 2)
        }
        for (let i = 0; i < 6 * area; i++) {
          c.save()
          c.translate(180 + (i % 3) * 316 + between(-70, 70), 155 + Math.floor(i / 3) * 310)
          c.rotate(i * 2.4 + 0.25)
          const red = i % 3 === 2 ? gold : coral
          shape(cream, 0.66, 0, 58, -35, 136, 0, 114, 38, 149, 13, 59)
          for (const s of [-1, 1]) ellipse(s * 25, -8, 14, 32, white, 0.6, -s * 0.65)
          c.beginPath()
          c.moveTo(8, 95)
          c.bezierCurveTo(-70, 2, -19, -105, 18, -65)
          c.bezierCurveTo(54, -23, 0, 23, 8, 95)
          fill(cream, 0.98)
          ellipse(1, -48, 19, 21, red, 1)
          ellipse(-9, -10, 16, 26, red, 0.94, -0.25)
          ellipse(9, 18, 8, 13, ink, 0.9, 0.3)
          for (const s of [-1, 1]) ellipse(s * 20, -54, 3, 5, ink, 1)
          c.restore()
        }
        break
      }
      case 22: {
        // Corona
        wash(tone('#8c82bf', '#080925'), tone('#ef9c9e', '#432353'), ink)
        stars(h)
        const x = 574,
          y = center
        mist(x, y, 460, gold, 0.98)
        for (let i = 0; i < 420; i++) {
          const a = rand() * tau,
            len = between(8, 132) * (1 + 0.48 * sin(5 * a))
          line(x + 149 * cos(a), y + 149 * sin(a), len * cos(a), len * sin(a), cream, 0.2, between(0.4, 3))
        }
        ellipse(x, y, 150, 150, gradient(y - 150, y + 150, ink, tone('#57417e', '#230f31')), 1)
        ring(x, y, 152, cream, 1, 5)
        mist(x + 120, y - 93, 76, white, 1)
        break
      }
      case 23: {
        // Rose window
        wash(ink, lilac, ink)
        c.translate(500, center)
        for (let k = 0; k < 9; k++) {
          const n = 12 + k * 6,
            r = 60 + k * 74
          for (let j = 0; j < n; j++) {
            c.rotate(tau / n)
            const half = r * Math.tan(PI / n)
            shape(
              [teal, lilac, gold, sky, coral, cream][((j % 3) + k) % 6],
              0.8,
              0,
              r - 52,
              half,
              r,
              0,
              r + 58,
              -half,
              r,
            )
            stroke(ink, 0.76, 5)
            ellipse(0, r, half * 0.38, 28, white, 0.21)
          }
          ring(0, 0, r + 15, cream, 0.44, 2)
        }
        moon(0, 0, 39, cream)
        break
      }
      case 24: {
        // Beacon
        wash(sky, tone('#ffdbb1', '#62476b'), teal)
        moon(708, depth * 0.55, 66, cream)
        water(depth, 708, teal, cream)
        birds(302, depth * 0.46)
        shape(ink, 0.85, 0, depth - 48, 226, depth - 10, 438, depth + 105, 0, depth + 170)
        const x = 206,
          y = depth - 214
        shape(cream, 1, x - 18, y, x + 18, y, x + 36, y + 205, x - 36, y + 205)
        for (let i = 1; i < 4; i++) {
          const t = y + i * 48,
            r = 18 + i * 4
          shape(coral, 1, x - r, t, x + r, t, x + r + 2, t + 23, x - r - 2, t + 23)
        }
        shape(ink, 1, x - 30, y - 30, x, y - 57, x + 30, y - 30)
        shape(ink, 1, x - 20, y - 30, x + 20, y - 30, x + 20, y, x - 20, y)
        line(x - 35, y, 70, 0, ink, 1, 7)
        shape(cream, 0.18, x, y - 14, w, 0, w, depth * 0.84)
        moon(x, y - 16, 10, cream)
        break
      }
      case 25: {
        // Sky lanterns
        wash(tone('#5669ab', '#101439'), tone('#e290a3', '#542442'), tone('#fac986', '#b2504a'))
        stars(h)
        for (let i = 0; i < 32 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = 8 + 48 * (i / (32 * area)) ** 3
          mist(x, y, 3 * r, gold, 0.43)
          c.beginPath()
          c.moveTo(x - r * 0.62, y + r)
          c.quadraticCurveTo(x - r * 1.8, y - r * 1.6, x, y - r * 1.35)
          c.quadraticCurveTo(x + r * 1.8, y - r * 1.6, x + r * 0.62, y + r)
          fill(gradient(y - r, y + r, coral, gold, cream), 0.97)
          ellipse(x, y + r, 0.63 * r, 0.16 * r, coral, 0.9)
          mist(x, y + r, r * 0.7, cream, 1)
        }
        break
      }
      case 26: {
        // Iridescent glass
        wash(tone('#dee7ff', '#132445'), tone('#ffcce4', '#512e61'), tone('#98edee', '#124653'))
        for (let i = 0; i < 23 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(15, 146)
          const g = c.createRadialGradient(x, y, 0, x, y, r)
          for (const [j, col] of [white + '00', lilac + '33', sky + '88', white + 'cc'].entries())
            g.addColorStop([0, 0.72, 0.92, 1][j], col)
          ellipse(x, y, r, r, g, 0.82)
          c.beginPath()
          c.arc(x, y, r * 0.89, PI * 1.08, PI * 1.54)
          stroke(white, 0.9, r * 0.045)
          ellipse(x + r * 0.41, y + r * 0.69, r * 0.29, r * 0.06, cream, 0.7, -0.51)
        }
        break
      }
      case 27: {
        // Folding fans
        wash(tone('#ffedcf', '#2b1734'), tone('#efafa9', '#673756'))
        for (let row = 0; row < h / 225 + 2; row++)
          for (let j = -1; j < 4; j++) {
            const x = j * 396 + (row % 2) * 198,
              y = 150 + row * 225
            const color = [teal, coral, lilac, ink][(row + j + 5) % 4]
            for (let k = 0; k < 24; k++) {
              const a = PI + (k * PI) / 24,
                b = a + PI / 24
              shape(
                color,
                0.98,
                x,
                y,
                x + 226 * cos(a),
                y + 226 * sin(a),
                x + 226 * cos(b),
                y + 226 * sin(b),
              )
              fill(k % 2 ? white : ink, 0.13)
              line(x, y, 224 * cos(a), 224 * sin(a), gold, 0.63, 1.4)
            }
            for (const r of [64, 70, 207, 216]) {
              c.beginPath()
              c.arc(x, y, r, PI, tau)
              stroke(cream, 0.78, 2)
            }
          }
        break
      }
      case 28: {
        // Surf seen from above
        wash(tone('#eac092', '#633c43'), tone('#ffedbe', '#9b6248'))
        const coast = (y: number) => 355 + 116 * sin(y / 189) + 45 * sin(y / 63)
        for (let i = 0; i < 7; i++) {
          c.beginPath()
          for (let y = 0; y < h + 8; y += 6)
            c.lineTo(coast(y) + i * 78 + sin(y / 8 + i) * 4 + between(-4, 4), y)
          c.lineTo(w, h)
          c.lineTo(w, 0)
          fill(i === 0 ? white : i < 3 ? tone('#4ce0ce', '#237b86') : teal, i === 0 ? 0.82 : 0.56)
          stroke(white, 0.65, 2)
        }
        for (let i = 0; i < 650 * area; i++) {
          const y = rand() * h,
            r = between(0.7, 5)
          ellipse(coast(y) + rand() ** 2 * 98, y, r, r, white, 0.54)
        }
        break
      }
      case 29: {
        // Dandelions
        wash(sky, tone('#caefc8', '#21516b'), pine)
        for (let i = 0; i < 30; i++) mist(rand() * w, rand() * h, between(14, 100), cream, 0.24)
        for (const [x, y, r] of [
          [220, center, 155],
          [754, center * 0.66, 96],
          [574, h * 0.82, 114],
        ]) {
          c.beginPath()
          c.moveTo(x, y)
          c.quadraticCurveTo(x - 115, y + 260, x + 70, h)
          stroke(pine, 0.84, 6)
          ellipse(x, y, 18, 18, gold, 0.86)
          for (let j = 0; j < 108; j++) {
            const a = j * 2.39996,
              s = r * Math.sqrt(rand())
            let u = x + s * cos(a),
              v = y + s * sin(a)
            if (j % 9 === 0) {
              u += rand() * 292
              v -= rand() * 124
            } else line(x, y, u - x, v - y, white, 0.71, 1.2)
            for (let k = -3; k <= 3; k++)
              line(u, v, 15 * cos(a + k * 0.32), 15 * sin(a + k * 0.32), cream, 0.86, 1.3)
          }
        }
        break
      }
      case 30: {
        // Topographic ink
        wash(tone('#e1f3df', '#10363e'), tone('#98d2ba', '#172541'))
        for (let j = 0; j < 4; j++) {
          const x = [90, 852, 435, 910][j],
            y = [120, center * 0.7, h * 0.8, h * 0.96][j]
          for (let k = 28; k > 0; k--) {
            c.beginPath()
            for (let i = 0; i <= 128; i++) {
              const a = (i * tau) / 128,
                r = k * (12 + 1.8 * sin(a * 3 + j + k * 0.08) + 1.4 * cos(a * 5 + j) + 0.7 * cos(a * 9))
              c.lineTo(x + r * cos(a) * 1.36, y + r * sin(a))
            }
            fill(teal, 0.055)
            stroke(k % 5 ? pine : cream, 0.76, k % 5 ? 1.3 : 3)
          }
        }
        break
      }
      case 31: {
        // Crystal facets
        wash(sky, white)
        const color = [lilac, teal, sky, white, tone('#5987dc', '#334a92')]
        const point = (i: number, j: number) => [i * 173 + between(-66, 66), j * 157 + between(-55, 55)]
        let row = Array.from({ length: 9 }, (_, i) => point(i - 1, -1))
        for (let j = 0; j < h / 157 + 2; j++) {
          const next = row.map((_, i) => point(i - 1, j))
          for (let i = 0; i < 8; i++) {
            const a = row[i],
              b = row[i + 1],
              d = next[i],
              e = next[i + 1]
            for (const triangle of [
              [...a, ...b, ...d],
              [...d, ...b, ...e],
            ]) {
              const pick = () => color[Math.floor(rand() * color.length)]
              shape(gradient(a[1], e[1], pick(), pick()), 0.74, ...triangle)
              stroke(white, 0.4, 1.4)
            }
          }
          row = next
        }
        break
      }
      case 32: {
        // Observatory
        wash(ink, lilac, tone('#f8bb9b', '#223055'))
        stars(h)
        for (let i = 0; i < 9; i++) {
          const x = rand() * w,
            y = rand() * depth,
            r = between(60, 280)
          const g = c.createLinearGradient(x, y, x + r, y - r * 0.5)
          g.addColorStop(0, white)
          g.addColorStop(1, white + '00')
          line(x, y, r, -r * 0.5, g, 0.9, 2)
          mist(x, y, 17, cream, 0.94)
        }
        const x = 680,
          y = depth
        ellipse(x, y, 91, 91, gradient(y - 91, y + 10, white, teal), 1)
        line(x - 24, y - 83, 48, 96, ink, 1, 28)
        line(x - 8, y - 58, -110, -90, ink, 1, 29)
        line(x - 102, y - 165, -29, 33, cream, 1, 10)
        shape(ink, 1, x - 103, y, x + 103, y, x + 103, y + 149, x - 103, y + 149)
        for (let i = -3; i <= 3; i++) line(x + i * 25, y + 18, 0, 32, gold, 0.95, 9)
        ridge(y + 103, 55, ink, 0.2)
        ridge(y + 164, 46, tone('#34355c', '#121832'), 2)
        break
      }
      case 33: {
        // Pagoda
        wash(tone('#f2b49c', '#452756'), tone('#fbdbb7', '#a05068'), coral)
        moon(362, center * 0.69, 110, cream)
        birds(136, center * 0.35)
        for (let i = 0; i < 4; i++)
          ridge(depth + i * 43, 46, gradient(depth - 40 + i * 40, h, lilac, cream), i * 1.7)
        const x = 706
        line(x, depth - 317, 0, 390, ink, 1, 5)
        for (let j = 0; j < 5; j++) {
          const y = depth - 236 + j * 61,
            r = 67 + 14 * j
          shape(ink, 1, x - r * 0.48, y, x + r * 0.48, y, x + r * 0.48, y + 79, x - r * 0.48, y + 79)
          for (let i = -2; i <= 2; i++) line(x + i * r * 0.16, y + 16, 0, 23, cream, 0.92, 6)
          c.beginPath()
          c.moveTo(x - r, y - 6)
          c.quadraticCurveTo(x - r * 0.6, y + 9, x, y - 46)
          c.quadraticCurveTo(x + r * 0.6, y + 9, x + r, y - 6)
          c.quadraticCurveTo(x, y + 23, x - r, y - 6)
          fill(ink, 1)
        }
        ridge(depth + 130, 56, ink, 1.1)
        break
      }
      case 34: {
        // Saturn
        wash(tone('#6463aa', '#070e25'), tone('#d898ba', '#321e55'), ink)
        mist(160, center, 440, sky, 0.56)
        stars(h)
        const x = 558,
          y = center
        c.translate(x, y)
        c.rotate(-0.34)
        for (const front of [false, true]) {
          for (let i = 0; i < 52; i++) {
            const r = 191 + i * 3.6
            if (i > 29 && i < 35) continue
            c.beginPath()
            c.ellipse(0, 0, r, r * 0.215, 0, front ? 0 : PI, front ? PI : tau)
            stroke(i % 4 ? cream : coral, between(0.21, 0.9), between(0.8, 3.8))
          }
          if (!front) {
            ellipse(0, 0, 158, 158, gradient(-158, 158, cream, gold, coral, lilac, ink), 1)
            c.save()
            c.clip()
            for (let i = 0; i < 32; i++)
              line(-160, between(-160, 160), 320, 0, cream, rand() * 0.21, between(1, 10))
            c.restore()
          }
        }
        moon(-300, -185, 26, sky)
        moon(253, 226, 44, lilac)
        break
      }
      case 35: {
        // Wisteria
        wash(tone('#c1e6ea', '#122942'), tone('#f5edff', '#45365b'), lilac)
        for (let i = 0; i < 60; i++) mist(rand() * w, rand() * h, between(20, 108), white, 0.32)
        for (let i = 0; i < 24; i++) {
          const x = rand() * w,
            len = between(160, 560),
            bend = between(-41, 41)
          line(x, 0, bend, len, pine, 0.48, 2)
          for (let j = 0; j < 30; j++) {
            const t = j / 30,
              r = between(14, 26) * (1 - t * 0.69),
              s = j % 2 ? 1 : -1
            const u = x + t * bend + s * r * 0.6,
              v = t * len
            ellipse(
              u,
              v,
              r * 0.7,
              r * 1.35,
              gradient(v - r, v + r, white, i % 2 ? lilac : tone('#947adc', '#7854a2')),
              0.88,
              -s * 0.6,
            )
            ellipse(u, v, r * 0.26, r * 0.55, cream, 0.8, -s * 0.6)
          }
        }
        for (let i = 0; i < 75 * area; i++)
          ellipse(rand() * w, rand() * h, 5, 13, white, 0.65, rand() * PI)
        break
      }
      case 36: {
        // Art deco skyline
        wash(tone('#f4c07b', '#182841'), coral, ink)
        for (let i = 0; i < 32; i++) {
          const a = (i * tau) / 32
          shape(
            cream,
            0.17,
            500,
            center,
            500 + 2000 * cos(a),
            center + 2000 * sin(a),
            500 + 2000 * cos(a + 0.09),
            center + 2000 * sin(a + 0.09),
          )
        }
        moon(500, center, 129, cream)
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 13; j++) {
            const x = j * 90 - 60 + k * 30,
              y = depth + 88 * k - between(45, 265) * Math.abs(cos(j * 0.258)),
              r = between(30, 66)
            const body = [lilac, teal, ink][k]
            shape(
              body,
              1,
              x - r,
              y,
              x - r * 0.58,
              y,
              x - r * 0.58,
              y - 25,
              x + r * 0.58,
              y - 25,
              x + r * 0.58,
              y,
              x + r,
              y,
              x + r,
              h,
              x - r,
              h,
            )
            line(x, y - 25, 0, -48, body, 1, 4)
            for (let i = -2; i <= 2; i++) line(x + i * r * 0.26, y + 9, 0, between(72, 233), gold, 0.69, 4)
            line(x - r, y, 0, h - y, cream, 0.75, 2)
          }
        break
      }
      case 37: {
        // Nautilus
        wash(tone('#ffd4b1', '#4c2846'), tone('#eda894', '#703c52'), lilac)
        c.translate(436, center)
        const radius = (a: number) => 7 * Math.exp(a * 0.175)
        for (let j = 0; j < 112; j++) {
          const a = j * 0.25,
            b = a + 0.25,
            r = radius(a),
            s = radius(b)
          c.beginPath()
          c.moveTo(r * cos(a), r * sin(a))
          c.lineTo(s * cos(b), s * sin(b))
          c.quadraticCurveTo(
            s * 0.72 * cos(b + 0.4),
            s * 0.72 * sin(b + 0.4),
            s * 0.33 * cos(b),
            s * 0.33 * sin(b),
          )
          c.lineTo(r * 0.33 * cos(a), r * 0.33 * sin(a))
          c.quadraticCurveTo(r * 0.72 * cos(a + 0.4), r * 0.72 * sin(a + 0.4), r * cos(a), r * sin(a))
          const g = c.createRadialGradient(0, 0, r * 0.33, 0, 0, s)
          g.addColorStop(0, ink)
          g.addColorStop(0.48, j % 2 ? coral : gold)
          g.addColorStop(1, cream)
          fill(g, 0.91)
          stroke(cream, 0.95, 1 + r * 0.005)
        }
        break
      }
      case 38: {
        // Fireflies
        wash(pine, tone('#89c494', '#19605d'), ink)
        mist(570, center, 412, cream, 0.55)
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 10; j++) {
            const x = between(-60, 1060),
              r = between(9, 32) * (k + 1),
              b = x + between(-85, 85)
            shape(ink, 0.18 + k * 0.17, x, 0, x + r, 0, b + r * 2, h, b, h)
            for (let i = 0; i < 8; i++)
              line(x + r * 0.5, i * 38, between(-176, 176), -145, ink, 0.33, r * 0.22)
          }
        for (let i = 0; i < 89 * area; i++) {
          const x = rand() * w,
            y = rand() * h,
            r = between(1.5, 5)
          mist(x, y, r * 8, gold, 0.64)
          ellipse(x, y, r, r, cream, 0.98)
        }
        break
      }
      case 39: {
        // Snow village
        wash(sky, lilac, white)
        moon(710, center * 0.48, 58, cream)
        for (let k = 0; k < 5; k++) {
          const y = depth - 60 + (k * (h - depth + 100)) / 5
          ridge(y, 45, gradient(y - 40, y + 115, white, sky), k * 2)
          for (let i = 0; i < 5; i++) {
            const x = i * 230 + rand() * 110,
              r = between(24, 54),
              b = y + between(-40, 24)
            shape(i % 2 ? coral : ink, 1, x - r, b, x, b - r, x + r, b, x + r, b + r, x - r, b + r)
            for (const s of [-1, 1]) {
              line(x, b - r, s * (r + 8), r + 8, white, 1, 11)
              line(x + s * r * 0.43, b + 7, 0, r * 0.48, cream, 1, r * 0.32)
            }
            mist(x, b + 16, 1.8 * r, gold, 0.26)
          }
        }
        for (let j = 0; j < 480 * area; j++) {
          const r = between(0.7, 4)
          ellipse(rand() * w, rand() * h, r, r, white, between(0.27, 0.92))
        }
      }
    }
    return
  }
  if (style === 16) {
    // Folded snow faces above a succession of pine ridges.
    wash(tone('#98ceee', '#16253e'), tone('#fbe7d3', '#3a3b5d'), tone('#a0cdd2', '#0a172e'))
    const skyLine = min(h * 0.63, max(360, h * 0.27))
    const snow = tone('#fffbfb', '#94b2d5')
    moon(724, skyLine * 0.38, 72 * unit, tone('#ffdba8', '#e6c28e'))
    if (dark) stars(skyLine)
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
      const edge = (x: number) => y + 48 * sin(0.006 * x + k * 2) + 15 * cos(0.011 * x - k)
      const pine = tone('#477796', '#061726')
      c.beginPath()
      for (let x = 0; x <= w; x += 5) c.lineTo(x, edge(x))
      c.lineTo(w, h)
      c.lineTo(0, h)
      fill(gradient(y - 70, y + 185, pine, tone('#ccdee0', '#2d435b')), 0.94)
      for (let x = 0; x < w; x += between(8, 23)) {
        const size = between(15, 60) * (1 + (0.65 * k) / rows),
          base = edge(x) + 10
        c.beginPath()
        c.moveTo(x, base - size)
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
            line(x, base - size * (0.93 - j * 0.094), size * j * 0.018, size * 0.083, snow, 0.49, 1.3)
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
        for (let t = 0; t <= 1; t += 0.014)
          c.lineTo(
            j * 13 * (1 - t * 0.58) + sin(t * 10 + j * 0.37) * 26 * t + sin(t * 26 + j) * 6,
            t * length,
          )
        const thread = dark ? neon : j % 3 ? pigment('#6267ae') : pigment('#885f9c')
        stroke(gradient(0, length, thread, thread + '00'), dark ? 0.72 : 0.57, j % 3 ? 2 : 7)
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
      c.moveTo(-138, 0)
      c.bezierCurveTo(-145, -193, 145, -193, 138, 0)
      for (let j = 0; j < 12; j++) c.quadraticCurveTo(126 - j * 23, 30, 115 - j * 23, 0)
      fill(gradient(-148, 18, tone('#ffffff', '#e6e6e6'), neon, tone('#8d7acc', '#40348c')), 0.65)
      stroke(tone('#f1ffff', '#d7e6e6'), 0.84, 3)
      c.save()
      c.clip()
      mist(-47, -88, 113, caustic, 0.52)
      for (let k = 0; k < 100; k++) {
        const r = 0.8 + 2.2 * sin(k) ** 4
        ellipse(129 * sin(k * 71), -66 + 69 * cos(k * 8.87), r, r, caustic, 0.61)
      }
      for (let k = 0; k < 4; k++) {
        c.beginPath()
        c.ellipse(0, -k * 5, 146, 55 + k * 4, 0, PI, tau)
        stroke(neon, 0.51, 1.4)
      }
      c.restore()
      for (let j = -5; j <= 5; j++) {
        c.beginPath()
        c.moveTo(0, -142)
        c.bezierCurveTo(j * 19, -120, j * 26, -42, j * 23, 0)
        stroke(neon, 0.64, 2.4)
      }
      ellipse(-40, -103, 37, 10, tone('#ffffff', '#e6e6e6'), 0.5, -0.41)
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
      pen.setLineDash([2, 5])
      pen.beginPath()
      pen.arc(x, y, 117, PI, tau)
      pen.moveTo(x - 57, y)
      pen.arc(x, y, 57, PI, tau)
      trace(rim, 0.93, 3)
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
    for (let i = 0; i < max(3, Math.ceil(h / 335)); i++) {
      const x = [640, 204, 882, 392][i % 4] + between(-54, 54),
        y = i === 0 ? min(204, h * 0.3) : i * 302 + 68
      const size = (i % 3 === 0 ? 1 : between(0.31, 0.69)) * unit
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
      mist(0, 118, 64, honey, 0.87)
      ellipse(0, 119, 4, 12, honey, 0.94)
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
      for (const y of [-65, -60, 16, 47, 52, 99]) {
        c.beginPath()
        c.moveTo(-123, y)
        c.quadraticCurveTo(0, y + 38, 123, y)
        stroke(honey, 0.86, 2)
      }
      for (let k = -5; k <= 5; k++) {
        const x = k * 17,
          y = 40 - x * x * 0.0012
        c.beginPath()
        c.moveTo(x, y - 12)
        c.lineTo(x + 7, y)
        c.lineTo(x, y + 12)
        c.lineTo(x - 7, y)
        c.closePath()
        fill(k % 2 ? honey : tone('#a73255', '#944271'), 0.92)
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
      for (const reflected of [false, true]) {
        const base = (x: number) => (reflected ? shore * 2 - edge(x) : edge(x))
        for (let j = 1; j <= 13; j++) {
          const lift = depth * (j / 13) ** 1.65 * (reflected ? 1.4 : -0.67)
          c.beginPath()
          for (let x = -110; x <= w + 50; x += 5) c.lineTo(x, base(x))
          for (let x = w + 50; x >= -110; x -= 5) {
            c.lineTo(x - lift * 0.21, base(x) + lift * (1 + 0.18 * sin(x * 0.012 + i)))
          }
          fill(hue, reflected ? 0.018 : 0.049)
        }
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
      for (let x = w; x >= 0; x -= 4) c.lineTo(x, shore * 2 - ridge(x) + 3 * sin(x * 0.39))
      fill(gradient(shore * 0.6, shore * 1.5, coast, coast, coast + '00'), 0.43 + i * 0.17)
      for (let x = 0; x < w; x += between(3, 8)) {
        const y = ridge(x)
        if (y > shore - 1) continue
        if (i < 2) {
          line(x, y, 16, max(0, ridge(x + 16) - y) + rand() * 9, frost, rand() * 0.32, 2)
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
      }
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
      fill(i % 4 ? stem : blade, between(0.05, 0.29))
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
        fill(gradient(sy - r * 2, sy, blade, stem), 0.68)
        line(sx, sy, dx * 0.7, -r * 1.45, pollen, 0.31, 0.86)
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
        if (r > 18) line(0, 0, len * 0.81, 0, blush, 0.43, 0.86)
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
      for (let j = 0; j < 21; j++) {
        const depth = (j / 20) ** 1.36
        c.beginPath()
        for (let x = 0; x <= w; x += 6) {
          const offset = 1 + depth * step * (0.93 + 0.37 * sin(x * 0.009 + i))
          c.lineTo(x, crest(x + 104 * depth) + offset)
        }
        stroke(gold, j ? 0.29 * (1 - depth) : 0.94, j ? 0.9 : 2.6)
      }
      c.restore()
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
          cell(13 * scale)
          fill(tone('#70cad3', '#56b0b9'), 0.72)
          stroke(pearl, 0.32, 1.4)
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
          for (let n = 0; n < 13; n++) {
            const [a, b] = pts[n % pts.length],
              t = between(0.14, 0.85) * scale
            ellipse(p.x + a * t, p.y + b * t, between(1, 6), 1.3, pearl, rand() * 0.65, -0.4)
          }
        } else {
          cell(2)
          stroke(pearl, 0.5, 0.76)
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
      c.globalAlpha = between(0.12, 0.39)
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
    }
    for (let i = 0; i < 240 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        l = between(12, 98)
      if (i % 3 === 0) line(x, y, l * 0.24, -l, gleam, 0.24, between(0.6, 2.1))
      const r = i % 11 === 0 ? between(11, 19) : between(1.5, 8)
      ellipse(x + r * 0.08, y + r * 0.16, r * 0.9, r * 1.19, shade, 0.28, 0.31)
      ellipse(x, y, r * 0.82, r * 1.15, gradient(y - r, y + r, shade, shade + '24', gleam), 0.72, 0.31)
      ellipse(x - r * 0.25, y - r * 0.67, r * 0.32, r * 0.19, tone('#ffffff', '#e6e6e6'), 0.8, -0.4)
      if (r > 6) {
        c.beginPath()
        c.ellipse(x, y, r * 0.69, r, 0.31, 0.18, 1.64)
        stroke(gleam, 0.69, 1.2)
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
        line(0, 0, cos(a) * r * 0.94, sin(a) * r * 0.94, glint, 0.32, 1.6)
        const d = between(0.38, 0.75) * r
        if (rand() < 0.23) ellipse(cos(a) * d, sin(a) * d, 2.3, 4, glint, 0.83)
      }
      c.restore()
      if (bloom) {
        const petal = tone('#ed7ca6', '#d76e9d')
        const tip = tone('#fffdf3', '#ffebeb')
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
          c.restore()
        }
        ellipse(x, y, r * 0.15, r * 0.065, tone('#ffd87e', '#e6bf65'), 0.9)
        for (let j = 0; j < 11; j++) {
          line(x, y, between(-0.18, 0.18) * r, between(-0.18, -0.04) * r, glint, 0.91, 2)
        }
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
          line(
            x + width * 0.5,
            horizon,
            0,
            end - horizon,
            gradient(horizon, end, hue, hue + '00'),
            0.16,
            width * 0.66,
          )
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
    for (let x = -13; x < w; x += 8) {
      const y = deck - 11 - 87 * cos(((x - 175) * PI) / 376) ** 2
      line(x, y, 0, deck - y, truss, 0.88, 1.6)
      ellipse(x, y, 1.8, 1.8, beacon, 0.98)
    }
    line(0, deck, w, 0, truss, 1, 8)
    line(0, deck - 4, w, 0, beacon, 0.93, 2)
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
      ellipse(x, y, r, r * 0.11, truss, 0.94)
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
      line(x, 0, h * slope, h, trunk, 0.28 + i * 0.044, r)
      const lit = x < 560 ? 1 : -1
      line(x + lit * r * 0.25, 0, h * slope, h, leaf, 0.28, r * 0.34)
      line(x + lit * r * 0.42, 0, h * slope, h, sun, 0.39, r * 0.066)
      for (let y = between(10, 180); y < h; y += between(156, 298)) {
        const left = x + slope * y,
          side = rand() < 0.5 ? -1 : 1
        line(left - r * 0.62, y, r * 1.24, 0, trunk, 0.88, 6)
        line(left - r * 0.61, y - 4, r * 1.22, 0, tone('#eaf1b2', '#d1d798'), 0.55, 2)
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
      ellipse(700 + cos(a) * d, moonY + sin(a) * d, r, r * 0.88, tone('#c89c83', '#926e77'), 0.096)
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
    for (let i = 0; i < rows; i++) {
      const y = ((1.41 + i * 0.91) * h) / rows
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
      c.lineTo(1200, y + 270)
      c.lineTo(-130, y + 270)
      fill(gradient(y - 125, y + 260, edge, body, body + '00'), 0.88)
      const rim = c.createLinearGradient(0, 0, w, 0)
      rim.addColorStop(0, edge + '22')
      rim.addColorStop(0.7, halo)
      rim.addColorStop(1, edge + '42')
      stroke(rim, 0.63 / (1 + i * 0.48), 2.8)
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
    const resolution = Math.min(2, Math.sqrt(6_000_000) / side)
    const pixels = Math.max(1, Math.round(side * resolution))
    canvas.width = canvas.height = pixels
    const ctx = canvas.getContext('2d')
    if (!ctx) return resolution
    if (solid) {
      ctx.fillStyle = solid
      ctx.fillRect(0, 0, pixels, pixels)
      return resolution
    }
    const scene = Number.isInteger(index) && index >= 0 && index < artCount ? index : 0
    // Keep liquidGL's square texture, but compose the whole height in portrait.
    // The 9% gutters cover the 7% pan on either side, including rounding.
    const size = Math.min(
      pixels,
      Math.max(Math.ceil(width * 1.18 * resolution), Math.ceil(pixels / 2.5)),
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
    }
    return resolution
  }
  return { paint, position, layout }
}
