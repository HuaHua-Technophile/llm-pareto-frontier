const palette = [
  '#168570',
  '#5365dd',
  '#c57321',
  '#a852b0',
  '#1686af',
  '#dc5369',
  '#74982d',
  '#885fdb',
  '#ad6b53',
  '#3998a0',
  '#be5693',
  '#66768f',
  '#5789e3',
  '#bf8835',
  '#658246',
]
const zooms = [null, null],
  boxing = [false, false]
const short = (p) =>
  p.model
    .replace('GPT-6.3 ', '')
    .replace('GPT-6.2 ', '')
    .replace('GPT-6.1 ', '')
    .replace('GPT-6 ', '')
    .replace(' / LB', '')
    .replace(/^Claude /, '') +
  ' ' +
  p.effort
function plot(i) {
  const v = views[i],
    el = $('#plot' + i)
  if (!el || !el.clientWidth) return
  const { eligible, front, knees, best, c, usd } = v
  const pts = state.only ? front : eligible
  if (!pts.length) {
    el.innerHTML =
      '<p style="padding:60px 5%">暂无可比坐标。请检查所选领域和多源限制。综合缺跨机构共同配置时，请切到 VB v4、LiveBench Coding 或 Terminal-Bench 4.1 查看单榜。缺 Sol medium 时可选原榜美元。正式集要求完整覆盖与多源验证。</p>'
    return
  }
  const W = Math.min(1600, el.clientWidth),
    H = Math.max(355, Math.min(780, W * 0.57, innerHeight * 0.51)),
    L = 53,
    R = W - 20,
    T = v.aa ? 57 : 34,
    B = H - 52
  const f = state.log ? Math.log : (x) => x,
    inv = state.log ? Math.exp : (x) => x
  const ext = (a, d) => {
    const m = Math.min(...a),
      M = Math.max(...a),
      pad = (M - m || 1) * d
    return [m - pad, M + pad]
  }
  const [x0, x1, y0, y1] = zooms[i] || [
    ...ext(
      pts.map((p) => f(p.cost)),
      0.09,
    ),
    ...ext(
      pts.map((p) => p.score),
      0.13,
    ),
  ]
  const X = (a) => L + ((a - x0) / (x1 - x0)) * (R - L),
    Y = (a) => B - ((a - y0) / (y1 - y0)) * (B - T)
  const x = (p) => X(f(p.cost)),
    y = (p) => Y(p.score),
    on = (p) => x(p) >= L && x(p) <= R && y(p) >= T && y(p) <= B
  const line = (a, b, d, e, color = 'var(--grid)', more = '') =>
    '<line x1="' +
    a +
    '" y1="' +
    b +
    '" x2="' +
    d +
    '" y2="' +
    e +
    '" stroke="' +
    color +
    '" ' +
    more +
    '/>'
  const tx = (a, b, t, align = 'start', add = '') =>
    '<text x="' + a + '" y="' + b + '" text-anchor="' + align + '" ' + add + '>' + esc(t) + '</text>'
  const name = (p) => (i ? p.vendor : p.model),
    groups = unique(eligible.map(name)).sort(),
    color = (p) => palette[groups.indexOf(name(p)) % palette.length]
  const path = (a, col, width, alpha) =>
    '<polyline fill="none" stroke="' +
    col +
    '" opacity="' +
    alpha +
    '" stroke-width="' +
    width +
    '" points="' +
    a.map((p) => x(p) + ',' + y(p)).join(' ') +
    '"/>'
  let svg =
    '<svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" font-family="system-ui, sans-serif" font-size="' +
    (W > 1050 ? 15 : 11.5) +
    '"><defs><clipPath id="mask' +
    i +
    '"><rect x="' +
    L +
    '" y="' +
    T +
    '" width="' +
    (R - L) +
    '" height="' +
    (B - T) +
    '"/></clipPath></defs>'
  svg +=
    (v.aa
      ? tx(6, 17, aaTitle) + tx(6, 37, aaDate + ' · ' + (i ? '全球选样' : 'GPT 选样') + ' · D')
      : tx(L, 17, c.bench === '综合' ? '能力指数 ↑' : '任务分 ↑') + tx(R, 17, '↖ 理想区域', 'end')) +
    tx(
      (R + L) / 2,
      H - 6,
      (v.aa
        ? usd
          ? 'Cost per Task (USD)'
          : 'Cost per Task / Sol medium'
        : usd
          ? '任务均费 · USD'
          : '任务成本 · Sol medium = 1×') + (state.log ? '  / log' : ''),
      'middle',
    )
  const nt = Math.max(3, Math.floor(W / 104))
  for (let j = 0; j <= nt; j++) {
    const a = x0 + ((x1 - x0) * j) / nt,
      value = inv(a)
    if (value >= 0) svg += line(X(a), B, X(a), T) + tx(X(a), B + 20, +value.toPrecision(3), 'middle')
  }
  for (let j = 0; j <= 5; j++) {
    const minScore = Math.max(0, y0),
      maxScore = Math.min(100, y1)
    if (maxScore <= minScore) break
    const a = minScore + ((maxScore - minScore) * j) / 5
    svg += line(L, Y(a), R, Y(a)) + tx(L - 9, Y(a) + 4, fmt(a, 1), 'end')
  }
  svg += '<g clip-path="url(#mask' + i + ')">'
  if (c.budget > 0)
    svg += line(
      X(f(c.budget)),
      T,
      X(f(c.budget)),
      B,
      'var(--gold)',
      'stroke-width="1.6" stroke-dasharray="5 4"',
    )
  const order = ['low', 'medium', 'high', 'xhigh', 'extra-high', 'max']
  if (state.lines)
    for (const k of unique(pts.map((p) => p.model))) {
      const a = pts
        .filter((p) => p.model === k)
        .sort((p, q) => order.indexOf(p.effort) - order.indexOf(q.effort))
      if (a.length > 1) svg += path(a, color(a[0]), 1.4, 0.55)
    }
  svg += path(front, 'var(--accent)', 2.6, 0.94) + '</g>'
  const visible = pts.filter(on).sort((a, b) => +front.includes(a) - +front.includes(b))
  const rects = visible.map((p) => [x(p) - 8, y(p) - 8, x(p) + 8, y(p) + 8])
  for (const p of visible) {
    const idx = eligible.indexOf(p),
      cx = x(p),
      cy = y(p),
      col = color(p)
    const r = v.subset.find((r) => r.id === p.id)
    const err = r.ci95HalfWidth ?? r.se
    if (state.errors && err && c.bench !== '综合')
      svg += line(cx, Y(p.score - err), cx, Y(p.score + err), col)
    svg +=
      '<g data-idx="' +
      idx +
      '" tabindex="0" role="button" aria-label="' +
      esc(p.id) +
      '" transform="translate(' +
      cx +
      ' ' +
      cy +
      ')">'
    if (knees.includes(p) || best.includes(p) || selected.has(p.id))
      svg +=
        '<circle r="10" fill="none" stroke="' +
        (best.includes(p) ? 'var(--gold)' : 'var(--accent)') +
        '" stroke-width="2"/>'
    if (knees.includes(p)) svg += '<circle r="13" fill="none" stroke="var(--accent)"/>'
    svg +=
      '<circle r="9" fill="transparent"/><' +
      (p.estimated ? 'path d="M0 -6L6 0L0 6L-6 0Z"' : 'circle r="5"') +
      ' fill="' +
      col +
      '" stroke="var(--card)" stroke-width="1.4" opacity="' +
      (front.includes(p) ? 1 : 0.65) +
      '"/></g>'
  }
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = (W > 1050 ? 15 : 11.5) + 'px system-ui'
  if (state.labels)
    for (const p of unique([...best, ...knees, ...front, ...visible]).filter(on)) {
      const title = short(p),
        width = ctx.measureText(title).width + 9,
        cx = x(p),
        cy = y(p)
      for (const [dx, dy] of [
        [12, -9],
        [12, 17],
        [-width - 10, -9],
        [-width - 10, 17],
        [-width / 2, -21],
        [-width / 2, 31],
        [16, -33],
        [-width - 14, 34],
      ]) {
        const a = cx + dx,
          b = cy + dy,
          rc = [a - 2, b - 15, a + width, b + 5]
        if (
          rc[0] < L ||
          rc[2] > R ||
          rc[1] < T ||
          rc[3] > B ||
          rects.some((t) => t[0] < rc[2] && t[2] > rc[0] && t[1] < rc[3] && t[3] > rc[1])
        )
          continue
        rects.push(rc)
        svg +=
          line(
            cx,
            cy,
            Math.min(a + width, Math.max(a, cx)),
            b - 4,
            color(p),
            'opacity=".45" pointer-events="none"',
          ) +
          tx(
            a,
            b,
            title,
            'start',
            'style="fill:var(--ink);paint-order:stroke;stroke:var(--card);stroke-width:3;pointer-events:none"',
          )
        break
      }
    }
  el.innerHTML =
    svg +
    '<rect id="rubber' +
    i +
    '" fill="var(--accent)" opacity=".15"/></svg><div class="legend">' +
    groups
      .map(
        (k, j) =>
          '<span><b style="color:' + palette[j % palette.length] + '">●</b>' + esc(k) + '</span>',
      )
      .join('') +
    '</div>'
  const node = el.firstChild
  node.querySelectorAll('[data-idx]').forEach((g) => {
    const p = eligible[g.dataset.idx]
    g.onpointerenter = g.onfocus = (e) => showTip(e, v, p)
    g.onpointerleave = g.onblur = hideTip
    g.onclick = () => pick(p.id)
    g.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') pick(p.id)
    }
  })
  const coords = (e) => {
    const a = node.getBoundingClientRect()
    return [((e.clientX - a.left) * W) / a.width, ((e.clientY - a.top) * H) / a.height]
  }
  const ux = (a) => x0 + ((a - L) / (R - L)) * (x1 - x0),
    uy = (b) => y0 + ((B - b) / (B - T)) * (y1 - y0)
  v.zoom = (k, a = (L + R) / 2, b = (T + B) / 2) => {
    if ((x1 - x0) * k < 1e-6 || (y1 - y0) * k < 1e-6 || (k > 1 && x1 - x0 > 100)) return
    zooms[i] = [
      ux(a) + (x0 - ux(a)) * k,
      ux(a) + (x1 - ux(a)) * k,
      uy(b) + (y0 - uy(b)) * k,
      uy(b) + (y1 - uy(b)) * k,
    ]
    plot(i)
  }
  node.onwheel = (e) => {
    if (!e.ctrlKey) return
    e.preventDefault()
    v.zoom(e.deltaY > 0 ? 1.25 : 0.8, ...coords(e))
  }
  node.onpointerdown = (e) => {
    if (e.target.closest('[data-idx]')) return
    const [a, b] = coords(e),
      box = e.shiftKey || boxing[i]
    node.setPointerCapture(e.pointerId)
    node.onpointermove = (ev) => {
      if (box) {
        const [d, h] = coords(ev),
          rect = $('#rubber' + i)
        for (const [k, t] of Object.entries({
          x: Math.min(d, a),
          y: Math.min(b, h),
          width: Math.abs(a - d),
          height: Math.abs(b - h),
        }))
          rect.setAttribute(k, t)
      }
    }
    node.onpointerup = (ev) => {
      node.onpointermove = node.onpointerup = null
      const [d, h] = coords(ev)
      if (box) {
        for (const p of visible)
          if ((x(p) - a) * (x(p) - d) <= 0 && (y(p) - b) * (y(p) - h) <= 0) selected.add(p.id)
        drawSelection()
      } else zooms[i] = [x0 + ux(a) - ux(d), x1 + ux(a) - ux(d), y0 + uy(b) - uy(h), y1 + uy(b) - uy(h)]
      plot(i)
    }
  }
}
function exportChart(i) {
  const original = $('#plot' + i + ' svg')
  if (!original) return
  const copy = original.cloneNode(true),
    style = getComputedStyle(document.body),
    box = original.viewBox.baseVal
  const css = (k) => style.getPropertyValue('--' + k)
  copy.setAttribute('width', box.width)
  copy.setAttribute('height', box.height)
  copy.querySelectorAll('text').forEach((t) => t.setAttribute('fill', css('soft')))
  const source = new XMLSerializer().serializeToString(copy).replace(/var\(--(\w+)\)/g, (_, k) => css(k))
  const img = new Image(),
    canvas = document.createElement('canvas'),
    g = canvas.getContext('2d')
  canvas.width = box.width * 3
  canvas.height = (box.height + 52) * 3
  g.scale(3, 3)
  img.onload = () => {
    g.fillStyle = css('card')
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.fillStyle = css('ink')
    g.font = 'bold 14px sans-serif'
    g.fillText(
      translate((i ? '全球' : 'GPT') + '  /  ' + views[i].c.bench + '  ·  ' + state.mode + '  /  2026-12-15'),
      12,
      22,
    )
    g.drawImage(img, 0, 30)
    g.font = '11px sans-serif'
    g.fillText(
      unique(views[i].subset.map((r) => (r.org === 'AA' ? 'Artificial Analysis' : r.org))).join(' · '),
      10,
      box.height + 46,
    )
    canvas.toBlob((b) => save('frontier-' + i + '.png', b))
  }
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
}
