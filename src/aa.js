import { matchesEvidence } from './state.js'
// Limited, attributed figure citations, transcribed at leaderboard display precision.
// Kept outside the calibration pool, raw exports and benchmark source arrays.
export const aaTitle = 'Artificial Analysis Intelligence Index v5.0.2'
export const aaSource = 'https://artificialanalysis.ai/leaderboards/models/'
export const aaDate = '2026-12-15'
export const aaRef = [
  // model, effort, index, Cost per Task USD, Time per Task Minutes, vendor, region, source
  ['GPT-6.3 Astra', 'max', 64, 6.13, 12.0, 'OpenAI', '美国', 'gpt-6-3-astra'],
  ['GPT-6.2 Sol', 'low', 41, 0.18, 1.5, 'OpenAI', '美国', 'gpt-6-2-sol'],
  ['GPT-6.2 Sol', 'medium', 52, 0.41, 3.3, 'OpenAI', '美国', 'gpt-6-2-sol'],
  ['GPT-6.2 Sol', 'high', 55, 0.56, 5.0, 'OpenAI', '美国', 'gpt-6-2-sol'],
  ['GPT-6.2 Sol', 'xhigh', 56, 0.65, 5.9, 'OpenAI', '美国', 'gpt-6-2-sol'],
  ['GPT-6.2 Sol', 'max', 57, 1.01, 9.8, 'OpenAI', '美国', 'gpt-6-2-sol'],
  ['GPT-6.1 Terra', 'max', 51, 0.96, 14.8, 'OpenAI', '美国', 'gpt-6-1-terra'],
  ['GPT-6 Luna', 'max', 28, 0.2, 8.2, 'OpenAI', '美国', 'gpt-6-luna'],
  [
    'Claude Fable 5.2',
    'max, Default Fallback',
    65,
    26.54,
    42.4,
    'Anthropic',
    '美国',
    'claude-fable-5-2',
  ],
  ['Gemini 4 Neon', 'xhigh', 62, 6.44, 21.5, 'Google', '美国', 'gemini-4-neon'],
  ['MiniMax-M4', 'max', 47, 1.74, 31.6, 'MiniMax', '中国', 'minimax-m4'],
  ['DeepSeek V4.1 Flash 1017', 'max', 32, 0.6, 10.4, 'DeepSeek', '中国', 'deepseek-v4-1-flash-1017'],
].map(([model, effort, score, usd, minutes, vendor, region, slug]) => ({
  model,
  effort,
  score,
  usd,
  minutes,
  vendor,
  region,
  id: model + ' · ' + effort,
  org: 'AA',
  bench: aaTitle,
  url: 'https://artificialanalysis.ai/models/' + slug + '/',
  date: aaDate,
  estimated: true,
  success: null,
}))
export function aaPoints(w, usd = false) {
  const ref = aaRef.find((r) => r.id === 'GPT-6.2 Sol · medium').usd
  const enabled = (axis, org) => !w.strict && w[org].AA > 0 && Object.values(w[axis]).some((v) => v > 0)
  const a = enabled('ability', 'ao') && w.ab[aaTitle] > 0,
    c = enabled('cost', 'co') && w.cb[aaTitle] > 0 && w.estimates
  return aaRef.map((r) => ({
    ...r,
    score: a ? r.score : null,
    cost: c ? r.usd / (usd ? 1 : ref) : null,
    grade: a && c ? 'D' : 'N/A',
    formal: false,
    domains: {},
    aw: a ? { [aaTitle]: 1 } : {},
    cw: c ? { [aaTitle]: 1 } : {},
    aOrg: a ? { AA: 1 } : {},
    cOrg: c ? { AA: 1 } : {},
    aEffective: a ? 1 : null,
    cEffective: c ? 1 : null,
    aHHI: a ? 1 : null,
    cHHI: c ? 1 : null,
    reasons: ['单机构外部指数，固定任务组合，未核实完整账单'],
  }))
}
export function aaView(s, i, analyze) {
  const c = s.cards[i],
    usd = c.usd
  const points = aaPoints(s.w, usd).filter(
    (p) =>
      matchesEvidence(p, c) &&
      (i || p.vendor === 'OpenAI') &&
      ['vendor', 'model', 'region', 'effort', 'grade'].every((k) => !c[k] || c[k] === p[k]),
  )
  // AA reports a fixed composite. Its pricing evidence is inspectable but
  // cannot be assigned to individual domains or used to infer ability gates.
  const ref = aaRef.find((r) => r.id === 'GPT-6.2 Sol · medium')
  const evidenceById = new Map(
    points.map((p) => {
      const row = aaRef.find((r) => r.id === p.id)
      const costs = p.cost > 0 ? (usd || row === ref ? [row] : [row, ref]) : []
      return [p.id, { ability: [], costs }]
    }),
  )
  const eligible = points
    .filter((p) => s.mode === '探索' && p.grade === 'D')
    .sort((a, b) => b.score - a.score || a.cost - b.cost)
  return {
    ...analyze(eligible, c.budget),
    eligible,
    points,
    usd,
    c,
    subset: aaRef,
    evidenceById,
    aa: true,
    calibration: [],
  }
}
