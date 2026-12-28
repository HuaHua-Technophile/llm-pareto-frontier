// Explain the active point without re-fitting calibration or counting drilldowns as new evidence.
import { fields } from './state.js'

const pct = (x) => (Number.isFinite(x) ? (100 * x).toFixed(2) + '%' : '—')
const names = (rows) => [...new Set(rows.map((r) => r.bench))].join('、')
const unique = (values) => [...new Set(values)]

export function inspectPoint(p, view, w) {
  const checks = []
  const add = (key, label, pass, value, need) => checks.push({ key, label, pass, value, need })
  const evidence = view.evidenceById?.get(p.id)
  const ability = evidence?.ability ?? []
  const costs = evidence?.costs ?? []
  const charges = costs.filter((r) => r.id === p.id)
  const used = unique([...ability, ...costs])
  const domain = (axis, label, rows, coverage, missing) => {
    const enabled = Object.keys(w[axis]).filter((k) => w[axis][k] > 0)
    const gap = (missing ?? enabled).map((k) => fields[k] || k)
    add(
      axis,
      label,
      !enabled.length ? false : rows.length && missing ? !gap.length : null,
      pct(coverage) + (gap.length ? ' · ' + gap.join('、') : ''),
      !enabled.length
        ? '先启用至少一个领域'
        : view.aa
          ? 'AA 总指数无法拆分，请提供各领域独立测量'
          : axis === 'ability'
            ? '补齐同版本同档的分项成绩，并通过跨机构校准'
            : '补齐缺测领域的同任务费用及 Sol medium 参照',
    )
  }
  domain('ability', '能力覆盖 100%', ability, p.aCoverage, p.missingA)
  domain('cost', '成本覆盖 100%', charges, p.cCoverage, p.missingC)
  const limit = (key, label, map, cap, need) => {
    const entries = Object.entries(map || {}).sort((a, b) => b[1] - a[1])
    const over = entries.filter(([, x]) => x > cap + 1e-12)
    add(
      key,
      label,
      entries.length ? !over.length : null,
      (over.length ? over : entries.slice(0, 1)).map(([k, x]) => k + ' ' + pct(x)).join(' · ') || '—',
      need,
    )
  }
  limit('org', '单机构 ≤ 25%', p.aOrg, 0.25, '至少需要 4 家独立评测机构，补齐后复核实际占比')
  limit('family', '单题库 ≤ 10%', p.family, 0.1, '至少需要 10 个独立题库，衍生项共享上限')
  const count = Object.keys(p.cOrg).length
  add('sources', '成本来源 ≥ 2', count >= 2, String(count), '增加独立执行方的可比计费记录')
  const anchors = ability.map(
    (r) => view.calibration.find((x) => x.org === r.org && x.bench === r.bench)?.anchors ?? 0,
  )
  add(
    'anchors',
    '共同配置 ≥ 8',
    anchors.length ? Math.min(...anchors) >= 8 : null,
    anchors.length ? String(Math.min(...anchors)) : '—',
    '同版同档复测共同配置，并通过留一误差检查',
  )
  const small = used.filter((r) => !(r.n >= 30))
  add(
    'sample',
    '各项样本 ≥ 30',
    used.length ? !small.length : null,
    small.length
      ? unique(small.map((r) => r.bench + ' · ' + (r.n ?? '—'))).join(' / ')
      : used.length
        ? String(Math.min(...used.map((r) => r.n)))
        : '—',
    '补足独立任务。重复运行、子题和隐藏检查不增加任务数',
  )
  const unclear = used.filter((r) => r.verified !== true || (costs.includes(r) && r.excludesFailures))
  add(
    'verified',
    '高可信核验',
    used.length ? !unclear.length : null,
    names(unclear) || '—',
    '核验评测执行方、任务独立性及完整费用范围，含失败尝试',
  )
  const estimated = costs.filter((r) => r.estimated)
  add(
    'observed',
    '实测费用',
    costs.length ? !estimated.length : null,
    names(estimated) || '—',
    '提供候选和参照的同口径实付记录。估算不能进入正式集',
  )
  if (estimated.length) {
    const invalid = estimated.filter(
      (r) => !(r.holdoutN >= 10 && Number.isFinite(r.mape) && r.mape >= 0 && r.mape <= 0.2),
    )
    add(
      'validation',
      '估算留出验证',
      !invalid.length,
      names(invalid) || '—',
      '至少 10 个留出样本且 MAPE ≤ 20%，满足后仍只可申请 C 级',
    )
  }
  if (view.aa || view.usd || view.c.bench !== '综合')
    add('scope', '综合评测', false, view.c.bench, '单榜仅供探索，切回综合查看多源资格')
  return { id: p.id, formal: p.formal, grade: p.grade, checks }
}
