// The preview and the background share one deterministic square composition.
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
]

export const artCount = artNames.length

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

  if (style === 0) {
    // Twisting ribbons with a pinched waist and fine engraved contours.
    for (let i = -1; i <= bands; i++) {
      ctx.save()
      ctx.translate(i % 2 ? w : 0, (i + 0.48) * step)
      ctx.scale(i % 2 ? -1 : 1, step / 520)
      const ribbon = ctx.createLinearGradient(0, 130, w, -180)
      ribbon.addColorStop(0, shadow)
      ribbon.addColorStop(0.36, ink)
      ribbon.addColorStop(0.63, light)
      ribbon.addColorStop(0.87, ink)
      ribbon.addColorStop(1, shadow)
      ctx.beginPath()
      ctx.moveTo(-50, 100)
      ctx.bezierCurveTo(340, -440, 610, 370, 1050, -230)
      ctx.lineTo(1050, 55)
      ctx.bezierCurveTo(580, 450, 370, -530, -50, 380)
      ctx.closePath()
      ctx.globalAlpha = dark ? 0.37 : 0.58
      ctx.fillStyle = ribbon
      ctx.fill()
      for (let j = 0; j <= 28; j++) {
        const t = j / 28
        ctx.beginPath()
        ctx.moveTo(-50, 100 + 280 * t)
        ctx.bezierCurveTo(340 + 30 * t, -440 - 90 * t, 610 - 30 * t, 370 + 80 * t, 1050, -230 + 285 * t)
        ctx.strokeStyle = j % 7 ? light : j % 14 ? gold : light
        ctx.globalAlpha = (j % 7 ? 0.25 : 0.75) * (dark ? 0.56 : 1)
        ctx.lineWidth = j % 7 ? 0.9 : 2.8
        ctx.stroke()
      }
      ctx.restore()
    }
  } else if (style === 1) {
    // Offset, translucent fans. Petals catch light along one folded edge.
    for (let i = 0; i < bands; i++) {
      ctx.save()
      ctx.translate(i % 2 ? 1030 : -30, (i + 0.52) * step)
      ctx.scale(i % 2 ? -1 : 1, step / 600)
      for (let j = 0; j < 7; j++) {
        ctx.save()
        ctx.rotate((j - 3) * 0.245 + 0.09 * Math.sin(i * 2))
        const reach = 685 + 155 * Math.cos(j * 1.3 + i)
        const petal = ctx.createLinearGradient(0, -155, 60, 112)
        petal.addColorStop(0, light)
        petal.addColorStop(0.31, j % 2 ? ink : shadow)
        petal.addColorStop(0.78, j % 3 ? sky : gold)
        petal.addColorStop(1, paper)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(reach * 0.26, -90, reach * 0.77, -264, reach, -61)
        ctx.bezierCurveTo(reach * 0.88, 166, reach * 0.43, 134, 0, 0)
        ctx.globalAlpha = dark ? 0.33 : 0.54
        ctx.fillStyle = petal
        ctx.fill()
        ctx.strokeStyle = light
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.restore()
      }
      ctx.restore()
    }
  } else if (style === 2) {
    // A sequence of valleys, separated by atmospheric haze.
    for (let i = 0; i < bands; i++) {
      const y = step * (i + 0.38)
      const sunX = i % 2 ? 730 : 270
      const radius = Math.min(88, step * 0.13)
      glow(ctx, sunX, y, radius * 2.7, gold, 0.48)
      ctx.beginPath()
      ctx.arc(sunX, y, radius, 0, tau)
      ctx.fillStyle = dark ? gold : light
      ctx.globalAlpha = dark ? 0.54 : 0.88
      ctx.fill()
      for (let j = 0; j < 4; j++) {
        const mid = y + step * (0.038 + 0.112 * j)
        const fog = ctx.createLinearGradient(0, mid - step * 0.13, 0, mid + step * 0.3)
        fog.addColorStop(0, j % 2 ? ink : shadow)
        fog.addColorStop(0.57, sky)
        fog.addColorStop(1, paper + '00')
        ctx.beginPath()
        for (let x = 0; x <= w; x += 2) {
          const p = x * 0.006 + i * 2.1 + j * 1.76
          const ridge =
            Math.sin(p) +
            0.39 * Math.sin(p * 2.8) +
            0.13 * Math.cos(p * 8.6) +
            0.044 * Math.sin(p * 23) +
            0.014 * Math.cos(p * 61)
          ctx.lineTo(x, mid + step * 0.089 * ridge)
        }
        ctx.lineTo(w, mid + step * 0.31)
        ctx.lineTo(0, mid + step * 0.31)
        ctx.closePath()
        ctx.globalAlpha = 0.45 + j * 0.1
        ctx.fillStyle = fog
        ctx.fill()
      }
    }
  } else {
    // Wide orbital arcs around alternating off-centre vanishing points.
    for (let i = 0; i < bands; i++) {
      ctx.save()
      ctx.translate(i % 2 ? 815 : 185, (i + 0.56) * step)
      ctx.rotate((i % 2 ? 1 : -1) * 0.39)
      ctx.scale(1, Math.min(0.85, step / 1050))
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
        for (const offset of [0, 9, 16]) {
          ctx.beginPath()
          ctx.arc(0, 0, r + offset, 0, tau)
          ctx.lineWidth = offset ? 1 : 3
          ctx.strokeStyle = offset ? light : sheen
          ctx.stroke()
        }
      }
      ctx.restore()
    }
  }
  ctx.restore()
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
        c.restore()
      }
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
        for (let j = 0; j < 3; j++) {
          const span = size * (0.095 + 0.039 * j)
          c.beginPath()
          c.moveTo(x, base - size * (1 - j * 0.23))
          c.lineTo(x - span, base - size * (0.48 - j * 0.25))
          c.lineTo(x + span, base - size * (0.48 - j * 0.25))
          fill(pine, 0.88)
        }
      }
    }
  } else if (style === 17) {
    // Translucent jellyfish. Draw the filaments behind the fluted bell.
    wash(tone('#a0e8f0', '#104252'), tone('#98c2e2', '#0c1e40'), tone('#ddcff0', '#20123c'))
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
        stroke(gradient(0, length, neon, neon + '00'), 0.72, j % 3 ? 2 : 7)
      }
      c.beginPath()
      c.moveTo(-138, 0)
      c.bezierCurveTo(-145, -193, 145, -193, 138, 0)
      for (let j = 0; j < 12; j++) c.quadraticCurveTo(126 - j * 23, 30, 115 - j * 23, 0)
      fill(gradient(-148, 18, tone('#ffffff', '#e6e6e6'), neon, tone('#8d7acc', '#40348c')), 0.65)
      stroke(tone('#f1ffff', '#d7e6e6'), 0.84, 3)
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
    for (let row = -1; row < h / 64 + 3; row++) {
      for (let j = -1; j < 5; j++) {
        const x = (2 * j + (row & 1)) * radius,
          y = row * 64
        const body = rand() < 0.2 ? tone('#91c5bd', '#234c5f') : tone('#a1b5d5', '#1e314b')
        c.beginPath()
        c.arc(x, y, radius, PI, tau)
        fill(gradient(y - radius, y, body, tone('#edf5f0', '#0b1729')), 0.9)
        for (let band = 0; band < 8; band++) {
          c.beginPath()
          c.arc(x, y, radius - 3 - band * 15, PI, tau)
          stroke(
            band === 0 ? tone('#ffd48d', '#e6ba73') : tone('#ffffff', '#a7cbd5'),
            band === 0 ? 0.85 : 0.46,
            band === 0 ? 4 : 2.5,
          )
        }
      }
    }
    for (let i = 0; i < area * 460; i++)
      line(rand() * w, rand() * h, between(2, 14), 0, tone('#ffedc6', '#e6d4ad'), 0.48, 1.2)
  } else if (style === 19) {
    wash(tone('#abd0ef', '#1d1e3d'), tone('#ffe0da', '#4f3b52'), tone('#fbeac5', '#163043'))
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
      }
      c.restore()
    }
  } else if (style === 4) {
    wash(tone('#aec5e1', '#0f193d'), tone('#c5ebe8', '#0e3a4d'), tone('#f0ecfb', '#1d224c'))
    stars(horizon)
    for (let i = 0; i < 3; i++) {
      const hue = [tone('#84ffcb', '#6ae6b1'), tone('#bcb6ff', '#a29de6'), tone('#5ee9f9', '#44cfdf')][i]
      const depth = min(450, horizon * 0.84)
      const phase = i * 2.1
      const edge = (x: number) =>
        horizon * (0.42 + i * 0.14) +
        depth * (0.18 * sin(x * 0.006 + phase) + 0.07 * cos(x * 0.011 - phase))
      c.beginPath()
      for (let x = 0; x <= w; x += 4) c.lineTo(x, edge(x))
      for (let x = w; x >= 0; x -= 4) c.lineTo(x + depth * 0.15, edge(x) - depth * 0.65)
      fill(gradient(horizon * 0.03, horizon * 0.82, hue + '00', hue + '22', hue + '99'), 0.66)
      for (let x = 0; x <= w; x += 3) {
        const y = edge(x),
          dy = depth * between(0.29, 0.81)
        line(x, y, dy * 0.18, -dy, gradient(y - dy, y, hue + '00', hue), between(0.05, 0.32), 2.6)
      }
    }
    const coast = tone('#7392b9', '#081628')
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      for (let x = 0; x <= w; x += 5) {
        const p = x * 0.018 + i * 2
        const rise =
          Math.abs(x / w - 0.54) * 0.48 + 0.045 * sin(p) + 0.02 * cos(p * 2.1) + 0.014 * rand()
        c.lineTo(x, horizon * (0.88 + i * 0.06 - rise))
      }
      c.lineTo(w, horizon)
      c.lineTo(0, horizon)
      fill(coast, 0.4 + i * 0.17)
    }
    water(horizon, 480, tone('#92d0dc', '#105e68'), tone('#bdffff', '#a4e6e6'))
    for (let i = 0; i < 14 * area; i++) {
      const x = rand() * w,
        y = between(horizon, h)
      ellipse(x, y, between(40, 180), between(2, 14), coast, 0.42)
    }
  } else if (style === 5) {
    const pink = tone('#ffb5b8', '#7a365a'),
      warm = tone('#ffda96', '#cf684a')
    wash(tone('#d9d3f7', '#2d2245'), pink, tone('#9ddde8', '#224967'), tone('#c9eff2', '#162f4b'))
    mist(710, horizon, 530, warm, 0.8)
    moon(710, horizon * 0.76, min(102, horizon * 0.28), tone('#ffd59d', '#e6bb83'))
    for (let i = 0; i < 24; i++) {
      const x = rand() * w,
        y = horizon * rand()
      ellipse(
        x,
        y,
        between(30, 220),
        between(0.5, 5),
        tone('#fff7e2', '#e6ddc9'),
        between(0.08, 0.34),
        -0.035,
      )
    }
    water(horizon, 710, tone('#a2d7e0', '#20294e'), tone('#fff2b3', '#e6d99a'))
    for (let i = 0; i < 6 * area; i++) {
      const y = between(horizon, h)
      c.beginPath()
      c.moveTo(-10, y)
      c.bezierCurveTo(300, y - 88, 720, y + 74, 1030, y - 98)
      c.lineTo(1030, y + 180)
      c.lineTo(-10, y + 180)
      fill(gradient(y - 90, y + 160, tone('#c2eeff', '#3d829a'), tone('#ffffff00', '#e6e6e600')), 0.46)
      stroke(tone('#fff4e2', '#e6dbc9'), 0.45, 1.4)
    }
    for (let i = 0; i < 9; i++) {
      const x = between(64, 455),
        y = between(0.26, 0.78) * horizon,
        r = between(6, 17)
      c.beginPath()
      c.moveTo(x - r, y - 4)
      c.quadraticCurveTo(x - 4, y - 6, x, y)
      c.quadraticCurveTo(x + 4, y - 9, x + r, y - 10)
      stroke(tone('#986a7d', '#e5cab7'), 0.69, 1.6)
    }
  } else if (style === 6) {
    wash(tone('#adc4e9', '#0a102c'), tone('#e9dbf9', '#301f46'), tone('#c6eaf8', '#10304a'))
    stars(h)
    const x = 670,
      y = min(h * 0.25, 540)
    mist(x, y, 580, tone('#fff0e1', '#776de1'), 0.42)
    for (let i = 0; i < 420 * area; i++) {
      const r = between(18, Math.hypot(700, h - y)),
        start = rand() * tau,
        arc = between(0.07, 1.6)
      c.beginPath()
      c.arc(x, y, r, start, start + arc)
      stroke(
        i % 5 ? tone('#edfcff', '#d4e3e6') : tone('#ffdea4', '#e6c48b'),
        between(0.17, 0.85),
        between(0.6, 2),
      )
      if (i % 6 === 0)
        ellipse(x + r * cos(start), y + r * sin(start), 2, 2, tone('#ffffff', '#e6e6e6'), 0.91)
    }
  } else if (style === 7) {
    wash(tone('#fef3dd', '#322544'), tone('#d2e9d7', '#1e3d44'), tone('#b4dbc7', '#0e2931'))
    const stem = tone('#6a9a7f', '#60a77f')
    for (let i = 0; i < 29 * area; i++) {
      const x = rand() * w,
        y = rand() * h
      mist(
        x,
        y,
        between(72, 150),
        i % 2 ? tone('#fbd077', '#e1b75e') : tone('#fff5c8', '#e6dcaf'),
        dark ? 0.08 : 0.3,
      )
    }
    for (let i = 0; i < 135 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = between(6, 31),
        wind = 60 * sin(y * 0.008) + 50
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + wind, y + r * 3, x + wind * 0.5, y + r * 10)
      stroke(stem, 0.47, r * 0.058)
      ellipse(x + wind * 0.66, y + r * 4, r * 0.35, r * 1.32, stem, 0.4, 0.83)
      const petal = [
        tone('#fa9391', '#e07a78'),
        tone('#fbf8ee', '#e1ded4'),
        tone('#f3c36e', '#daa955'),
        tone('#d7b5fb', '#bd9ce2'),
      ][i % 4]
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6 + i
        ellipse(
          x + r * 0.57 * cos(a),
          y + r * 0.4 * sin(a),
          r * 0.52,
          r * 0.31,
          petal,
          dark ? 0.48 : 0.78,
          a,
        )
      }
      ellipse(x, y, r * 0.26, r * 0.19, tone('#b16e4c', '#975532'), 0.82)
      ellipse(x - r * 0.06, y - r * 0.09, r * 0.14, r * 0.09, tone('#ffdc73', '#e6c259'), 0.92)
    }
  } else if (style === 8) {
    const sand = tone('#ffc98e', '#884d32'),
      rose = tone('#de988a', '#683748')
    wash(tone('#e6e1f9', '#2d2244'), tone('#ffe9c8', '#452b3c'), sand)
    moon(323, horizon * 0.5, min(95, horizon * 0.31), tone('#fff1bd', '#e6d7a4'))
    const n = max(4, Math.round(h / 198)),
      step = h / n
    for (let i = 0; i < n; i++) {
      const y = (i + 1) * step,
        a = between(0, tau)
      for (let j = 0; j < 10; j++) {
        c.beginPath()
        for (let x = 0; x <= w; x += 5) {
          const t = x * 0.004 + a
          c.lineTo(x, y + step * (0.44 * sin(t) + 0.15 * cos(2 * t) + 0.033 * j + 0.02 * j * sin(t)))
        }
        if (j === 0) {
          c.lineTo(w, h + step)
          c.lineTo(0, h + step)
          fill(
            gradient(
              y - step * 0.52,
              y + step * 0.75,
              i % 2 ? rose : sand,
              tone('#ffefc3', '#5c3b52'),
              i % 2 ? sand : rose,
            ),
            1,
          )
        } else stroke(tone('#fff2d3', '#e6d8b9'), 0.45 / j ** 0.65, j === 1 ? 2.1 : 1)
      }
    }
  } else if (style === 9 || style === 11) {
    // Clip a small neighbourhood of the jittered lattice to bisectors.
    // The resulting cells share an edge exactly; the ice leaves open channels.
    const ice = style === 11
    const ink = ice ? tone('#6689af', '#19486b') : tone('#5b9394', '#407a78')
    const pearl = ice ? tone('#eeffff', '#d4e6e6') : tone('#edffec', '#d4e6d3')
    wash(tone('#daf1ec', '#10393f'), ink, tone('#b7e0dc', '#13273f'))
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
        const scale = ice ? between(0.52, 0.95) : 1
        const cell = (drop: number) => {
          c.beginPath()
          for (const [x, y] of pts) c.lineTo(p.x + x * scale, p.y + y * scale + drop)
          c.closePath()
        }
        if (ice) {
          cell(11)
          fill(tone('#70cad3', '#56b0b9'), 0.53)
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
        if (!ice) {
          cell(2)
          stroke(pearl, 0.5, 0.76)
        }
      }
  } else if (style === 10) {
    wash(tone('#bed9e9', '#132335'), tone('#e0deee', '#2f2643'), tone('#9fc1db', '#0e1b2c'))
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
      ellipse(x, y, r, r, hue, dark ? 0.14 : 0.29)
      stroke(hue, 0.32, 1.1)
    }
    for (let i = 0; i < 240 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        l = between(12, 98)
      line(x, y, -l * 0.28, l, tone('#dcf2ff', '#c2d8e6'), 0.36, 1.3)
      const r = between(2, 11)
      ellipse(
        x,
        y,
        r * 0.82,
        r * 1.15,
        gradient(y - r, y + r, tone('#355a75', '#1c415c'), tone('#f5fdff', '#dce4e6')),
        0.45,
        0.31,
      )
      ellipse(x - r * 0.25, y - r * 0.67, r * 0.32, r * 0.19, tone('#ffffff', '#e6e6e6'), 0.8, -0.4)
    }
  } else if (style === 12) {
    wash(tone('#a4dbd7', '#15404c'), tone('#d4d2ec', '#323256'), tone('#a5cdde', '#17374b'))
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
    for (let i = 0; i < 15 * area; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = between(34, 97)
      ellipse(x + 4, y + 8, r, r * 0.48, tone('#25565e', '#0c3c44'), 0.29)
      c.beginPath()
      c.moveTo(x, y)
      c.ellipse(x, y, r, r * 0.46, -0.19, 0.33, tau)
      fill(
        gradient(y - r * 0.46, y + r * 0.46, tone('#adce91', '#94b478'), tone('#308576', '#176b5d')),
        0.82,
      )
      stroke(tone('#e1f7aa', '#c8dd90'), 0.75, 1.4)
      if (i % 3 === 0) {
        for (let j = 0; j < 9; j++) {
          const a = (j - 4) * 0.36
          ellipse(
            x + sin(a) * r * 0.31,
            y - cos(a) * r * 0.29,
            r * 0.125,
            r * 0.36,
            j % 2 ? tone('#f6b1cc', '#dd97b2') : tone('#ffedee', '#e6d4d4'),
            dark ? 0.62 : 0.92,
            a,
          )
        }
        ellipse(x, y, r * 0.15, r * 0.065, tone('#ffd87e', '#e6bf65'), 0.9)
      }
    }
  } else if (style === 13) {
    wash(tone('#b6b6eb', '#121530'), tone('#f8c5d4', '#452449'), tone('#9dc7f1', '#0e2843'))
    moon(653, horizon * 0.48, min(115, horizon * 0.42), tone('#ff81aa', '#e66891'))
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
            0.29,
            width * 0.66,
          )
          for (let i = 0; i < 32; i++)
            line(x + rand() * width, between(horizon, end), between(3, 18), 0, hue, 0.47, 1.4)
        }
        x += width + between(1, 6)
      }
    }
  } else if (style === 14) {
    wash(tone('#fbf9dc', '#102a2f'), tone('#d0eace', '#1f443a'), tone('#b6dcc5', '#152931'))
    for (let i = 0; i < 12; i++) {
      const x = rand() * w,
        slope = between(-0.17, 0.17),
        r = between(7, 24)
      const trunk = tone('#579978', '#091f20')
      line(x, 0, h * slope, h, trunk, 0.28 + i * 0.044, r)
      line(x - r * 0.28, 0, h * slope, h, tone('#d6ee9d', '#bcd483'), 0.27, r * 0.16)
      for (let y = between(10, 180); y < h; y += between(156, 298)) {
        const left = x + slope * y,
          side = rand() < 0.5 ? -1 : 1
        line(left - r * 0.62, y, r * 1.24, 0, trunk, 0.88, 6)
        line(left - r * 0.61, y - 4, r * 1.22, 0, tone('#eaf1b2', '#d1d798'), 0.55, 2)
        c.beginPath()
        c.moveTo(left, y)
        c.quadraticCurveTo(left + side * 68, y - 94, left + side * 203, y - 104)
        stroke(trunk, 0.64, 2.6)
        for (let j = 0; j < 9; j++) {
          const angle = between(-1.33, 1.04),
            reach = between(35, 123)
          const a = left + side * (46 + j * 15),
            b = y - 62 - j * 4.5
          c.beginPath()
          c.moveTo(a, b)
          c.quadraticCurveTo(
            a + side * reach * 0.5,
            b - 24,
            a + side * cos(angle) * reach,
            b + sin(angle) * reach,
          )
          c.quadraticCurveTo(a + side * reach * 0.47, b + 9, a, b)
          fill(j % 3 ? trunk : tone('#8fb270', '#51794e'), between(0.4, 0.9))
        }
      }
    }
  } else {
    wash(tone('#bfcef8', '#0e1629'), tone('#f4d9ed', '#473255'), tone('#c6ddfb', '#1d3861'))
    stars(h * 0.72)
    moon(700, horizon * 0.54, 102 * unit, tone('#fceac5', '#e3d1ac'))
    const rows = max(2, Math.ceil(h / 225))
    for (let i = 0; i < rows; i++) {
      const y = ((1.36 + i) * h) / rows
      const phase = i * 2.33
      const edge = tone('#fff9ee', '#9b8fb5')
      const body = tone('#c6d8fb', '#243357')
      // A single scalloped skyline per bank keeps the lower clouds in shade.
      const crest = (x: number) => y + sin(x * 0.006 + phase) * 68 + cos(x * 0.019 + phase) * 31
      for (let j = 0; j < 27; j++) {
        const x = rand() * w
        mist(x, crest(x), between(46, 146), edge, 0.25)
      }
      c.beginPath()
      c.moveTo(-130, y)
      for (let x = -130; x < 1100;) {
        const next = x + between(36, 122)
        const ridge = min(crest(x), crest(next)) - between(6, 49)
        c.bezierCurveTo(x + 4, ridge, next - 14, ridge, next, crest(next))
        x = next
      }
      c.lineTo(1200, y + 270)
      c.lineTo(-130, y + 270)
      fill(gradient(y - 125, y + 260, edge, body, body + '00'), 0.88)
      c.save()
      c.clip()
      for (let j = 0; j < 50; j++) {
        const x = rand() * w
        mist(x, crest(x) + between(15, 96), between(42, 132), j % 3 ? body : edge, 0.38)
      }
      c.restore()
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
    // A tall phone would lose roughly half of a cover-sized scene. Limit the
    // original square to 118% of the viewport width and extend its colours beyond it.
    const size = Math.min(pixels, Math.ceil(width * 1.18 * resolution))
    if (size === pixels) {
      drawArtwork(canvas, scene, dark, tint)
      return resolution
    }
    const print = document.createElement('canvas')
    print.width = print.height = size
    drawArtwork(print, scene, dark, tint)
    // A low-resolution colour field continues the sky and foreground without
    // stretching the detailed artwork or duplicating objects above/below it.
    const field = document.createElement('canvas')
    field.width = field.height = 12
    const brush = field.getContext('2d')!
    brush.imageSmoothingQuality = 'high'
    brush.drawImage(print, 0, 0, 12, 12)
    ctx.drawImage(field, 0, 0, pixels, pixels)
    const pad = Math.floor((pixels - size) / 2)
    const fade = Math.min(size * 0.09, pad)
    if (fade > 0) {
      const ink = print.getContext('2d')!
      const mask = ink.createLinearGradient(0, 0, 0, size)
      mask.addColorStop(0, 'transparent')
      mask.addColorStop(fade / size, 'black')
      mask.addColorStop(1 - fade / size, 'black')
      mask.addColorStop(1, 'transparent')
      ink.globalCompositeOperation = 'destination-in'
      ink.fillStyle = mask
      ink.fillRect(0, 0, size, size)
    }
    ctx.drawImage(print, pad, pad)
    return resolution
  }
  return { paint, position, layout }
}
