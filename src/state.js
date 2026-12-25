export const fields = {
  code: '编程与软件工程',
  agent: 'Agent 与工具调用',
  office: '专业办公',
  general: '通用分析',
  math: '数学与科学',
  vision: '多模态与指令',
}
export const presets = {
  综合均衡: [30, 30, 15, 10, 10, 5],
  编程开发: [70, 30, 0, 0, 0, 0],
  Agent: [15, 70, 10, 0, 0, 5],
  数理研究: [10, 0, 0, 15, 75, 0],
  商业办公: [0, 20, 65, 10, 0, 5],
}
export const vector = (values) => Object.fromEntries(Object.keys(fields).map((k, i) => [k, values[i]]))
export const unique = (a) => [...new Set(a)]
export const dimensions = ['ability', 'cost', 'ao', 'co', 'ab', 'cb']
export function initial(rows) {
  const all = (k) =>
    Object.fromEntries(
      unique([
        ...rows.map((r) => r[k]),
        ...(k === 'org' ? ['AA'] : ['Artificial Analysis Intelligence Index v5.0.2']),
      ]).map((x) => [x, 100]),
    )
  const card = (bench, usd) => ({
    bench,
    usd,
    budget: 2,
    vendor: '',
    model: '',
    effort: '',
    region: '',
    grade: '',
  })
  return {
    v: 1,
    theme: 'light',
    tab: 0,
    preset: '综合均衡',
    linked: true,
    mode: '探索',
    labels: true,
    lines: true,
    log: true,
    only: false,
    ultra: false,
    errors: false,
    remember: {},
    cards: [card('综合', false), card('综合', false)],
    w: {
      ability: vector(presets.综合均衡),
      cost: vector(presets.综合均衡),
      ao: all('org'),
      co: all('org'),
      ab: all('bench'),
      cb: all('bench'),
      estimates: true,
      strict: false,
      multi: true,
    },
  }
}
export function toggle(s, g, k, on) {
  const key = g + '/' + k
  if (!on && s.w[g][k] > 0) s.remember[key] = s.w[g][k]
  s.w[g][k] = on ? s.w[g][k] || s.remember[key] || 100 : 0
}
export function restore(raw, rows) {
  const s = JSON.parse(raw),
    d = initial(rows)
  if (
    ![...Object.keys(presets), '自定义'].includes(s.preset) ||
    s.v !== 1 ||
    ![0, 1, 2].includes(s.tab) ||
    !['light', 'dark', 'oled'].includes(s.theme) ||
    !['正式', '扩展', '探索'].includes(s.mode) ||
    !Array.isArray(s.cards) ||
    s.cards.length !== 2
  )
    throw Error('版本或视图不兼容')
  const number = (v) => Number.isFinite(v) && v >= 0 && v <= 1e9
  const weights = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(number)
  if (!s.w || typeof s.w !== 'object' || Array.isArray(s.w)) throw Error('权重无效')
  if (Object.hasOwn(s.w, 'multi') && typeof s.w.multi !== 'boolean') throw Error('权重无效')
  for (const k in d) if (typeof d[k] === 'boolean' && typeof s[k] !== 'boolean') throw Error(k)
  for (const g of dimensions) {
    if (!weights(s.w[g])) throw Error('权重无效')
    for (const k of Object.keys(d.w[g])) d.w[g][k] = s.w[g][k] ?? d.w[g][k]
  }
  for (const k of ['estimates', 'strict']) if (typeof s.w[k] !== 'boolean') throw Error(k)
  // Keep custom weights from links saved before the source audit.
  for (const c of s.cards) {
    if (c?.bench === 'Terminal-Bench 4.1') Object.assign(c, { bench: '综合', usd: false })
  }
  if (s.remember && typeof s.remember === 'object') {
    for (const key of Object.keys(s.remember)) {
      if (key.endsWith('/Terminal-Bench') || key.endsWith('/Terminal-Bench 4.1')) delete s.remember[key]
    }
  }
  for (const c of s.cards)
    if (
      !number(c.budget) ||
      typeof c.usd !== 'boolean' ||
      !['综合', ...Object.keys(d.w.ab)].includes(c.bench) ||
      ['model', 'region', 'vendor', 'grade', 'effort'].some((k) => typeof c[k] !== 'string')
    )
      throw Error('图表配置无效')
  if (!weights(s.remember)) throw Error('缓存数值无效')
  if (s.linked) d.w.cost = { ...d.w.ability }
  return {
    ...s,
    tab: s.tab === 1 ? 1 : 0,
    w: { ...d.w, estimates: s.w.estimates, strict: s.w.strict, multi: s.w.multi !== false },
  }
}
export function makeView(rows, s, i, evaluate, analyze) {
  const c = s.cards[i],
    w = s.w,
    single = c.bench !== '综合'
  const subset = rows.filter((r) => r.effort !== 'ultra' && (!single || r.bench === c.bench))
  const ev = evaluate(subset, w),
    usd = single && c.usd
  const points = ev.points
    .map((p) => {
      const r = subset.find((r) => r.id === p.id)
      if (usd) {
        const usable =
          !r.excluded &&
          r.usd > 0 &&
          w.cost[r.domain] &&
          w.co[r.org] &&
          w.cb[r.bench] &&
          (!w.strict || (r.verified && !r.estimated)) &&
          (!r.estimated || w.estimates)
        return {
          ...p,
          cost: usable ? r.usd : null,
          cw: usable ? { [r.bench]: 1 } : {},
          cOrg: usable ? { [r.org]: 1 } : {},
          cHHI: usable ? 1 : null,
          cEffective: usable ? 1 : null,
          cCoverage: usable ? w.cost[r.domain] / Object.values(w.cost).reduce((a, b) => a + b) : 0,
          grade: usable && p.score != null ? 'D' : 'N/A',
          estimated: r.estimated,
          formal: false,
          reasons: [
            r.estimated ? '单榜美元为单源估算，仅供探索' : '单榜美元仅作单源对照',
            ...p.reasons.filter((x) => !x.includes('参照')),
          ],
        }
      }
      return p
    })
    .filter(
      (p) =>
        (i || p.vendor === 'OpenAI') &&
        ['model', 'vendor', 'region', 'effort', 'grade'].every((k) => !c[k] || c[k] === p[k]),
    )
  const eligible = points
    .filter(
      (p) =>
        p.cost > 0 &&
        (single || !w.multi || (Object.keys(p.aOrg).length >= 2 && Object.keys(p.cOrg).length >= 2)) &&
        Number.isFinite(p.score) &&
        (s.mode === '探索' || p.formal || (s.mode === '扩展' && p.grade === 'C')),
    )
    .sort((a, b) => b.score - a.score || a.cost - b.cost)
  return {
    ...analyze(eligible, c.budget),
    points,
    eligible,
    subset,
    usd,
    c,
    calibration: ev.calibration,
  }
}
