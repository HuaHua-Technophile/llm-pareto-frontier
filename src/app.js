const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const esc = (x) =>
  String(x ?? '—').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const fmt = (v, n = 2) => (Number.isFinite(v) ? v.toFixed(n) : '—'),
  pct = (v) => (Number.isFinite(v) ? fmt(100 * v, 1) + '%' : '—')
const money = (v, p) => (v.usd ? '$' + fmt(p.cost, 3) : fmt(p.cost, 3) + '×')
const names = (ps) => ps.map((p) => esc(p.id)).join('、') || '—'
const opts = (values, value) =>
  values.map((k) => '<option value="' + esc(k) + '" ' + (value === k ? 'selected' : '') + '>' + esc(k) + '</option>').join('')
const btn = (label, action, on = false) =>
  '<button class="action ' + (on ? 'on' : '') + '" onclick="' + action + '">' + esc(label) + '</button>'
const source = (r) =>
  '<a target="_blank" rel="noopener noreferrer" href="' + esc(r.url) + '">' + esc(r.org) + ' ↗</a>'
const table = (h, rows) =>
  '<div class="scroll"><table><thead><tr>' +
  h.map((k) => '<th>' + k + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows.map((row) => '<tr>' + row.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>'
const fraction = (obj) =>
  Object.entries(obj)
    .map(([k, v]) => esc(fields[k] || k) + ' ' + pct(v))
    .join(' · ') || '—'
const block = (k, title, html) =>
  '<details id="' + k + '"><summary>' + title + '</summary>' + html + '</details>'
let rows = datasets[0].concat(datasets[1]),
  extra = datasets[2],
  state = initial(rows),
  views = [],
  selected = new Set(),
  warning = ''
const storage = 'frontier.v2'
const standalone =
  location.protocol === 'file:' || location.pathname.endsWith('/llm-pareto-frontier.html')
const pageIndex = () =>
  standalone ? Number(location.hash === '#global') : Number(document.documentElement.dataset.page)
const webRoot = 'https://huahua-technophile.github.io/llm-pareto-frontier/'
const routes = ['./', './global.html']
let pageId = pageIndex()
try {
  const config = location.hash.startsWith('#s=')
    ? decodeURIComponent(location.hash.slice(3))
    : localStorage.getItem(storage)
  if (!config && !location.hash && localStorage.getItem('frontier.v1')) {
    const old = restore(localStorage.getItem('frontier.v1'), rows)
    state = { ...old, cards: initial(rows).cards }
  }
  if (location.hash === '#aa') {
    state = initial(rows)
    Object.assign(state.cards[pageId], { bench: aaTitle, usd: true })
  } else if (config) {
    state = restore(config, rows)
    if (location.hash.startsWith('#s=') && state.tab === 1 && pageId === 0) {
      if (standalone) pageId = 1
      else location.replace('./global.html' + languageQuery() + location.hash)
    }
  }
} catch {
  warning = '未识别保存的配置，已载入公开默认值。'
}
function save(name, data) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
function downloadData(format) {
  if (views.some((v, i) => v.aa && state.tab === i)) {
    alert(translate('AA 引用图可导出署名 PNG。导出 CSV 或 JSON 前请切换到其他任务。'))
    return
  }
  if (rows.some((r) => r.org === 'AA') && !confirm(translate('含授权数据衍生结果。仅限本地使用，请勿公开传播。')))
    return
  const result = views.flatMap((v, i) =>
    !v.aa && state.tab === i
      ? v.eligible.map((p, j) => ({
          ...p,
          chart: i ? '全球' : 'GPT',
          benchmark: v.c.bench,
          unit: v.usd ? 'USD' : 'ratio',
          rank: j + 1,
          front: v.front.includes(p),
          sweet: v.knees.includes(p),
          best: v.best.includes(p),
        }))
      : [],
  )
  if (format === 'JSON')
    return save(
      'frontier.json',
      JSON.stringify(
        { config: state, result, records: rows.filter((r) => r.org !== 'AA'), excluded: extra },
        null,
        2,
      ),
    )
  const keys = Object.keys(result[0] || { id: 0, score: 0, cost: 0 })
  const quote = (x) => {
    const s = typeof x === 'object' ? JSON.stringify(x) : String(x)
    return '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  }
  save(
    'frontier.csv',
    '\ufeff' +
      [keys, ...result.map((p) => keys.map((k) => p[k]))]
        .map((row) => row.map(quote).join(','))
        .join('\r\n'),
  )
}
function set(k, x) {
  state[k] = x
  render()
}
function clearFilters(i) {
  for (const k of ['vendor', 'model', 'region', 'effort', 'grade']) state.cards[i][k] = ''
  render()
}
function change(i, k, x) {
  const c = state.cards[i]
  c[k] = x
  if (k === 'bench') {
    c.usd = x !== '综合' && !rows.some((r) => r.id === 'GPT-6.2 Sol · medium' && r.bench === x)
    for (const f of ['vendor', 'model', 'region', 'effort', 'grade']) c[f] = ''
  }
  render()
}
function showAA() {
  const c = state.cards[pageId]
  c.bench = aaTitle
  c.usd = true
  for (const k of ['vendor', 'model', 'region', 'effort', 'grade']) c[k] = ''
  render()
}
function toolbar() {
  $('#tabs').innerHTML = ['GPT 系列', '全球模型']
    .map(
      (t, i) =>
        '<a href="' +
        (standalone ? (i ? '#global' : '#gpt') : routes[i] + languageQuery()) +
        '" ' +
        (pageId === i ? 'aria-current="page"' : '') +
        '>' +
        t +
        '</a>',
    )
    .join('')
  $('#toolbar').innerHTML =
    '<button class="primary" onclick="openWeights()">☷　调整权重</button><button onclick="showAA()">AA 对照</button><button onclick="toggleReview()">来源审阅</button><select aria-label="预设" onchange="preset(this.value)">' +
    opts([...Object.keys(presets), '自定义'], state.preset) +
    '</select><select aria-label="证据集" onchange="set(\'mode\',this.value)">' +
    opts(['探索', '扩展', '正式'], state.mode) +
    '</select>' +
    Object.entries({
      only: '仅前沿',
      labels: '标签',
      lines: '档位连线',
      log: '对数轴',
      errors: '误差',
      ultra: 'ultra 专区',
    })
      .map(
        ([k, l]) =>
          '<label><input type="checkbox" ' +
          (state[k] ? 'checked' : '') +
          ' onchange="set(\'' +
          k +
          '\',this.checked)">' +
          l +
          '</label>',
      )
      .join('') +
    '<label><input type="checkbox" ' +
    (state.w.estimates ? 'checked' : '') +
    ' onchange="state.w.estimates=this.checked;render()">含折算费用</label>' +
    '<label title="只影响综合探索。能力与费用各至少两家来源"><input type="checkbox" ' +
    (state.w.multi ? 'checked' : '') +
    ' onchange="state.w.multi=this.checked;render()">综合限多源</label>' +
    ['CSV', 'JSON'].map((k) => btn('↓ ' + k, "downloadData('" + k + "')")).join('')
}
function drawCard(i) {
  const v = views[i],
    { c, front, eligible, best, knees, subset } = v,
    container = $('#c' + i)
  if (!container) return
  const filters = container.querySelector('details')?.open
  const select = (k, label, values) =>
    '<select aria-label="' +
    label +
    '" onchange="change(' +
    i +
    ",'" +
    k +
    '\',this.value)"><option value="">全部' +
    label +
    '</option>' +
    opts(values, c[k]) +
    '</select>'
  const metric = (title, ps) =>
    '<div><span>' +
    title +
    '</span><b>' +
    names(ps) +
    '</b>' +
    (ps.length ? '<small>' + fmt(ps[0].score) + ' 分　' + money(v, ps[0]) + '</small>' : '') +
    '</div>'
  container.innerHTML =
    '<div class="split"><h2>' +
    (i ? '全球模型' : 'GPT 系列') +
    ' <span class="tag">' +
    eligible.length +
    ' 配置</span></h2><div class="row"><select aria-label="任务基准" onchange="change(' +
    i +
    ",'bench',this.value)\">" +
    opts(
      ['综合', aaTitle, ...unique(rows.filter((r) => i || r.vendor === 'OpenAI').map((r) => r.bench))],
      c.bench,
    ) +
    '</select>' +
    btn('全屏', 'full(' + i + ')') +
    '</div></div>' +
    '<div class="split"><div class="row"><label>预算 <input type="number" min="0" step=".1" value="' +
    c.budget +
    '" onchange="change(' +
    i +
    ',\'budget\',Math.min(1e9,Math.max(0,+this.value)))"></label><select aria-label="成本单位" ' +
    (c.bench === '综合' ? 'disabled' : '') +
    ' onchange="change(' +
    i +
    ",'usd',this.selectedIndex===1)\">" +
    opts(['倍数 ×', '原榜 $'], v.usd ? '原榜 $' : '倍数 ×') +
    '</select></div><div class="row">' +
    btn('−', 'views[' + i + '].zoom?.(1.3)') +
    btn('＋', 'views[' + i + '].zoom?.(.75)') +
    btn('框选', 'box(' + i + ')', boxing[i]) +
    btn('复位', 'resetPlot(' + i + ')') +
    btn('↓ PNG', 'exportChart(' + i + ')') +
    '</div></div>' +
    '<details ' +
    (filters ? 'open' : '') +
    '><summary>筛选 · ' +
    esc([c.region, c.vendor, c.model, c.effort, c.grade].filter(Boolean).join(' / ') || '全部候选') +
    '</summary><div class="row">' +
    Object.entries({ region: '地区', vendor: '厂商', model: '型号', effort: '档位', grade: '等级' })
      .map(([k, t]) =>
        select(
          k,
          t,
          k === 'grade'
            ? ['A', 'B', 'C', 'D']
            : unique(subset.filter((r) => i || r.vendor === 'OpenAI').map((r) => r[k])).sort(),
        ),
      )
      .join('') +
    btn('清除筛选', 'clearFilters(' + i + ')') +
    '</div></details>' +
    '<div id="plot' +
    i +
    '"></div><div class="metrics">' +
    metric('预算内最高分', best) +
    metric('Sweet Spot · 拐点', knees) +
    metric('最高分', eligible.slice(0, 1)) +
    '</div>' +
    '<p>' +
    front.length +
    ' 个前沿点　·　' +
    (v.aa
      ? '<a href="' + aaSource + '">Artificial Analysis ↗</a> · 2026-12-15 · 9 项评测，固定配比。'
      : c.bench === '综合'
        ? '跨环境探索，按已有领域计算。勾选综合限多源时，两个轴各需至少两家机构。覆盖率见排名表。'
        : esc(subset[0]?.org) +
          '　·　' +
          esc(subset[0]?.n) +
          ' 题　·　' +
          (v.usd ? '原榜均费' : '同任务费用比')) +
    '</p>' +
    capabilities(v)
  plot(i)
}
function full(i) {
  if (document.fullscreenElement) document.exitFullscreen()
  else $('#c' + i).requestFullscreen?.()
}
function resetPlot(i) {
  zooms[i] = null
  plot(i)
}
function box(i) {
  boxing[i] = !boxing[i]
  drawCard(i)
}
function pick(id) {
  if (selected.has(id)) selected.delete(id)
  else selected.add(id)
  drawSelection()
  more()
  views.forEach((_, i) => plot(i))
  hideTip()
}
function hideTip() {
  $('#tip').style.display = 'none'
}
function showTip(e, v, p) {
  const box = $('#tip'),
    a = e.currentTarget.getBoundingClientRect()
  box.innerHTML =
    '<b>' +
    esc(p.id) +
    '</b>　' +
    p.grade +
    ' · ' +
    (v.front.includes(p) ? '前沿' : '被支配') +
    '<br>' +
    fmt(p.score) +
    ' 分　' +
    money(v, p) +
    '<br>' +
    Object.entries(p.domains)
      .map(([k, x]) => fields[k] + ' ' + fmt(x))
      .join(' / ') +
    '<br>能力 ' +
    fraction(p.aw) +
    '<br>费用 ' +
    fraction(p.cw) +
    '<br>' +
    v.subset
      .filter((r) => r.id === p.id)
      .map((r) => source(r) + ' · ' + fmt(r.minutes) + ' 分钟 · 成功 ' + success(r))
      .join('<br>') +
    '<br>点击加入下方对比'
  box.style.display = 'block'
  box.style.left = Math.max(4, Math.min(innerWidth - box.offsetWidth - 6, a.right + 8)) + 'px'
  box.style.top = Math.max(4, Math.min(innerHeight - box.offsetHeight - 6, a.top + 8)) + 'px'
}
function success(r) {
  return r.success == null
    ? '未知'
    : r.success === 0
      ? '无成功样本'
      : r.success + '/' + r.n * r.repeats + ' · ' + pct(r.success / (r.n * r.repeats))
}
function drawSelection() {
  const ps = views.flatMap((v, i) =>
    state.tab === i ? v.eligible.filter((p) => selected.has(p.id)).map((p) => [v, p]) : [],
  )
  const el = $('#selection')
  el.innerHTML = selected.size
    ? '<h3>已选 ' +
      selected.size +
      ' 项　' +
      btn('清空', 'selected.clear();render()') +
      '</h3>' +
      table(
        ['配置', '基准', '得分', '成本', '状态', '能力权重', '成本权重', '来源及耗时'],
        ps.map(([v, p]) => [
          esc(p.id),
          esc(v.c.bench),
          fmt(p.score),
          money(v, p),
          p.grade + ' · ' + (v.front.includes(p) ? '前沿' : '被支配'),
          fraction(p.aw),
          fraction(p.cw),
          v.subset
            .filter((r) => r.id === p.id)
            .map((r) => source(r) + ' ' + fmt(r.minutes) + ' min · ' + success(r))
            .join('<br>'),
        ]),
      )
    : ''
}
function rawTable(rs) {
  return table(
    [
      '模型 / 档位',
      '基准',
      '来源',
      '原分 / 满分',
      '题量 × 轮',
      '成功',
      '$/题',
      '$/成功',
      '分钟/题',
      '工具',
      '版本',
      '日期',
      '口径',
    ],
    rs.map((r) => [
      esc(r.id),
      esc(r.bench),
      source(r),
      fmt(r.raw) + ' / ' + esc(r.max),
      esc(r.n) + ' × ' + esc(r.repeats),
      success(r),
      fmt(r.usd, 5),
      r.success === 0
        ? '无成功样本'
        : r.success && !r.excluded && !r.excludesFailures
          ? fmt((r.totalUsd ?? r.usd * r.n * r.repeats) / r.success, 4)
          : '未知',
      fmt(r.minutes),
      esc(r.tool),
      esc(r.version),
      esc(r.date),
      esc(r.notes),
    ]),
  )
}
function ultraBlock() {
  const list = rows.filter((r) => r.bench === 'Radar 4' && ['ultra', 'max'].includes(r.effort))
  return (
    '<h3 class="warn">ultra · 仅四题，完整费用未知</h3><p>Codex Radar OAuth 单题墙钟均值。子代理实际数量、单独费用与覆盖范围均未知，排除失败与评审，不能据此比较完整开销。Luna 无 ultra 记录。</p>' +
    rawTable(list)
  )
}
function analysis(v, i) {
  const rank = v.eligible.map((p, j) => {
    const prev = v.front.filter((q) => q.cost < p.cost).at(-1)
    const alt = v.front.find(
      (q) => q.cost <= p.cost && q.score >= p.score && q !== p && (q.cost < p.cost || q.score > p.score),
    )
    return [
      j + 1,
      btn(p.id, 'pick(views[' + i + '].eligible[' + j + '].id)', selected.has(p.id)),
      fmt(p.score),
      money(v, p),
      p.grade,
      v.front.includes(p) ? '◆ 前沿' : '—',
      prev ? fmt((p.score - prev.score) / (p.cost - prev.cost)) : '—',
      alt ? esc(alt.id) : '—',
      pct(p.aCoverage),
      pct(p.cCoverage),
    ]
  })
  return (
    block(
      'rank' + i,
      (v.aa ? aaTitle + ' · ' + aaDate + ' · ' : '') +
        (i ? '全球' : 'GPT') +
        ' · 排名、边际收益与更优替代',
      '<p>边际收益按相对前一个更便宜前沿点的分差除以成本增量计算。选择名称加入对比。</p>' +
        table(
          [
            '#',
            '配置',
            '分数',
            '成本',
            '级别',
            '状态',
            '分 / 成本增量',
            '支配它的配置',
            '能力覆盖',
            '成本覆盖',
          ],
          rank,
        ),
    ) +
    block(
      'audit' + i,
      (i ? '全球' : 'GPT') + ' · 有效权重与约束审计',
      table(
        [
          '配置',
          '等级',
          '能力题库',
          '费用题库',
          '能力机构',
          '费用机构',
          '能力 HHI / 有效数',
          '费用 HHI / 有效数',
          '未达标原因',
        ],
        v.points.map((p) => [
          esc(p.id),
          p.grade,
          fraction(p.aw),
          fraction(p.cw),
          fraction(p.aOrg),
          fraction(p.cOrg),
          fmt(p.aHHI) + ' / ' + fmt(p.aEffective),
          fmt(p.cHHI) + ' / ' + fmt(p.cEffective),
          esc(p.reasons.join('；')),
        ]),
      ),
    )
  )
}
function radar(p) {
  const keys = Object.keys(fields),
    xy = (j, r) => [155 + Math.sin((j * Math.PI) / 3) * r, 124 - Math.cos((j * Math.PI) / 3) * r]
  return (
    '<svg viewBox="0 0 310 280">' +
    [25, 50, 75, 100]
      .map(
        (r) =>
          '<polygon points="' +
          keys.map((_, j) => xy(j, r).join(',')).join(' ') +
          '" fill="none" stroke="var(--line)"/>',
      )
      .join('') +
    keys
      .map((k, j) => {
        const a = xy(j, 116),
          b = xy(j, p.domains[k] ?? 0)
        return (
          '<text x="' +
          a[0] +
          '" y="' +
          (a[1] + 4) +
          '" font-size="11" text-anchor="middle" fill="var(--soft)">' +
          fields[k].slice(0, 3) +
          ' ' +
          fmt(p.domains[k], 0) +
          '</text>' +
          (p.domains[k] != null
            ? '<line x1="155" y1="124" x2="' +
              b[0] +
              '" y2="' +
              b[1] +
              '" stroke="var(--accent)" stroke-width="4"/>'
            : '')
        )
      })
      .join('') +
    '<text x="155" y="269" text-anchor="middle" font-size="12" fill="var(--ink)">' +
    esc(p.id) +
    '</text></svg>'
  )
}
function matrix() {
  const benches = unique(rows.map((r) => r.bench))
  return table(
    ['配置', ...benches.map(esc)],
    unique(rows.map((r) => r.id)).map((id) => [
      esc(id),
      ...benches.map((b) => {
        const r = rows.find((t) => t.id === id && t.bench === b)
        return r
          ? '<div style="background:rgba(25,160,130,' +
              r.score / 230 +
              ');padding:4px">' +
              fmt(r.score, 1) +
              ' / $' +
              fmt(r.usd, 3) +
              '</div>'
          : '—'
      }),
    ]),
  )
}
function sensitivityHTML() {
  const s = sensitivity(rows, state.w, 1, aaPoints(state.w))
  const list = [s.baseline, ...s.removed, ...s.combinations, ...s.endpoints, ...s.perturbations]
  return (
    '<p>以综合探索 1× 为固定审计预算，不套用候选筛选。ρ、τ 与 Jaccard 仅用共同样本，缺数据记 —。移除行以机构名标记。四组合对照使用 Artificial Analysis Intelligence Index v5.0.2（2026-12-15）。覆盖按两套配置并集统计，排名和推荐限双方均有坐标的同名同档配置。不同运行环境仅作敏感性分析。</p>' +
    table(
      [
        '方案',
        '配置',
        '覆盖率',
        '共同',
        '能力 ρ',
        '能力 τ',
        '成本 ρ',
        '成本 τ',
        '前沿 J',
        '预算推荐',
        '拐点',
        '前沿',
        '完整名次',
      ],
      list.map((x) => [
        esc(x.name),
        x.available == null ? x.n : x.available + ' / ' + x.total,
        pct(x.coverage),
        x.common,
        ...[x.spearman, x.kendall, x.costSpearman, x.costKendall, x.jaccard].map((n) => fmt(n, 3)),
        ...[x.best, x.knees, x.front, x.ranking].map((a) => esc(a.join(' / ') || '—')),
      ]),
    ) +
    table(
      ['轴', '机构', '最低', '平均', '最高', '平均 HHI', '平均有效数'],
      ['ability', 'cost'].flatMap((k) =>
        s.concentration[k].map((x) => [
          k,
          esc(x.org),
          pct(x.min),
          pct(x.avg),
          pct(x.max),
          fmt(s.concentration[k[0] + 'HHI']),
          fmt(s.concentration[k[0] + 'Effective']),
        ]),
      ),
    )
  )
}
function more() {
  const keep = $$('#more details[open]').map((e) => e.id)
  const ev = evaluate(
    rows.filter((r) => r.effort !== 'ultra'),
    state.w,
  )
  const chosen = ev.points
    .filter((p) => (selected.size ? selected.has(p.id) : p.cost && p.score != null))
    .sort((a, b) => b.score - a.score)
  const plots = selected.size ? chosen : chosen.slice(0, 4)
  const hist = unique(rows.map((r) => r.bench)).map((b) => {
    const xs = rows
      .filter((r) => r.bench === b && r.usd > 0 && r.effort !== 'ultra')
      .map((r) => r.usd)
      .sort((a, b) => a - b)
    return [
      esc(b),
      xs.length,
      ...[0, 0.25, 0.5, 0.75, 1].map((k) => fmt(xs[Math.floor((xs.length - 1) * k)], 4)),
      '<span class="barplot" style="width:' +
        Math.min(100, Math.log1p(xs.at(-1) || 0) * 22) +
        'px"></span>',
    ]
  })
  $('#more').innerHTML =
    (state.ultra ? ultraBlock() : '') +
    views.map((v, i) => (state.tab === i ? analysis(v, i) : '')).join('') +
    block(
      'radar',
      '能力雷达与每题费用分布',
      '<p>综合校准后的可用领域，默认前四，选点后显示所选配置。缺项不画轴线。费用按各榜原始美元统计，分位取下整。</p><div class="radars">' +
        plots.map(radar).join('') +
        '</div>' +
        table(['任务', '样本', '最低', 'P25', 'P50', 'P75', '最高', 'log(1+最高)'], hist),
    ) +
    block(
      'heat',
      '跨榜热力图与证据覆盖矩阵',
      '<p>各格为单榜原分 / 每题美元。空格表示缺测。不同列不能直接相减。</p><div id="hm"></div>',
    ) +
    block(
      'cal',
      '校准、噪声与饱和检查',
      '<p>Sol 五档均为 23/23、231/231。功能通过率剔除，仅比较代码质量。误差仅在单榜披露对应区间时绘制，Terminal-Bench 为 95% 区间，未知不补。</p>' +
        table(
          [
            '机构',
            '题库',
            '样本',
            '共同',
            '留一 MAE',
            '≥98',
            '≤2',
            '平均档间极差',
            '噪声 SE',
            '质量系数',
            '状态',
          ],
          ev.calibration.map((t) => [
            esc(t.org),
            esc(t.bench),
            t.n,
            t.anchors,
            fmt(t.mae),
            pct(t.ceiling),
            pct(t.floor),
            fmt(t.effortRange),
            fmt(t.noise),
            fmt(t.quality),
            esc(t.mode),
          ]),
        ),
    ) +
    block('sens', '逐机构剔除、AA 四组合与权重扰动', '<div id="sensitivity"></div>') +
    block(
      'raw',
      '原始统计与来源 · ' + rows.length + ' 条 + ' + extra.length + ' 条隔离记录',
      '<p>仅发布统计结果。费用细项未列出的均未知，版本、评测方与工具见表。</p><div id="rawdata"></div>',
    ) +
    block(
      'special',
      'ultra 与 max · 独立小样本核查',
      state.ultra ? '对照已展开在分析区顶部。' : ultraBlock(),
    )
  for (const [k, target, fn] of [
    ['sens', 'sensitivity', sensitivityHTML],
    ['raw', 'rawdata', () => rawTable(rows) + '<h3>隔离记录</h3>' + rawTable(extra)],
    ['heat', 'hm', matrix],
  ]) {
    const elem = $('#' + k)
    elem.ontoggle = () => {
      if (elem.open && !$('#' + target).innerHTML) $('#' + target).innerHTML = fn()
    }
  }
  keep.forEach((k) => {
    if ($('#' + k)) $('#' + k).open = true
  })
  return ev
}
function render() {
  hideTip()
  document.body.className = state.theme
  $('#theme').value = state.theme
  state.tab = pageId
  document.title =
    (pageId ? '全球模型' : 'GPT 系列') + ' · LLM Pareto Frontier · 模型性价比与思考强度对比'
  $('#cards article').id = 'c' + pageId
  toolbar()
  views = []
  views[pageId] =
    state.cards[pageId].bench === aaTitle
      ? aaView(state, pageId, analyze)
      : makeView(rows, state, pageId, evaluate, analyze)
  zooms.fill(null)
  drawCard(pageId)
  drawSelection()
  const aaVisible = views.some((v, i) => v.aa && state.tab === i)
  $('#aa-note').hidden = !aaVisible
  if (aaVisible)
    $('#aa-note').innerHTML =
      '<b>' +
      aaTitle +
      ' · ' +
      aaDate +
      '</b>　<a href="' +
      aaSource +
      '">原榜 ↗</a>　<a href="https://artificialanalysis.ai/models/comparisons/">9 项评测说明 ↗</a><p>选取四款 GPT 的 max、Sol 其他四档和四款其他厂商模型作对照。原指数不能拆成自定义领域分。费用是 AA 任务组合的加权均费，时间是推理估算，均非完整账单或墙钟时间。下方四组合审计以 Sol medium 为 1×。如无点，请检查 AA 机构、题库、折算费用及探索开关。</p>' +
      table(
        ['模型及原生档位', aaTitle, 'Cost per Task (USD)', 'Time per Task (Minutes)'],
        aaRef.map((p) => [
          '<a href="' + p.url + '">' + esc(p.id) + ' ↗</a>',
          p.score,
          '$' + fmt(p.usd),
          fmt(p.minutes, 1),
        ]),
      )
  const ev = more(),
    empty = dimensions.filter((g) => !Object.values(state.w[g]).some(Boolean))
  $('#status').innerHTML =
    (warning ? esc(warning) + '　' : '') +
    (empty.length ? '<b class="warn">存在全零权重，相关计算暂停。</b> ' : '') +
    '综合正式 ' +
    ev.points.filter((p) => p.formal).length +
    ' · 可绘制 ' +
    ev.points.filter((p) => p.score != null && p.cost > 0).length +
    (state.w.multi
      ? ' · 双轴多源 ' +
        ev.points.filter(
          (p) =>
            p.score != null &&
            p.cost > 0 &&
            Object.keys(p.aOrg).length >= 2 &&
            Object.keys(p.cOrg).length >= 2,
        ).length
      : ' · 含单源') +
    (pageId === 1 &&
    state.cards[1].bench === '综合' &&
    state.w.multi &&
    views[1].eligible.length &&
    views[1].eligible.every((p) => p.vendor === 'OpenAI')
      ? '<div class="world-note">本批同时具备多源成绩和费用的配置都来自 OpenAI。' +
        btn('查看含单源的全球模型', 'state.w.multi=false;render()') +
        '</div>'
      : '') +
    '　|　当前公开数据未满足覆盖与来源上限。◆ API 折算　● 账单或余额差　<span class="good">━ 前沿 / 双圈拐点</span>　<span class="warn">虚线预算 / 金圈最优</span>　·　拖动平移，Ctrl + 滚轮缩放，点击对比。' +
    (state.errors && !views.some((v) => v.subset.some((r) => r.se || r.ci95HalfWidth))
      ? ' 无可绘制的同口径区间。'
      : '')
  try {
    localStorage.setItem(storage, JSON.stringify(state))
  } catch {}
}
