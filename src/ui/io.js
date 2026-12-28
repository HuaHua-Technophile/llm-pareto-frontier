import sourceCheck from '../../docs/source-check.json' with { type: 'json' }

import { details } from './evidence.js'
import { inspectPoint } from '../eligibility.js'

export function save(name, data) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
// Export the ranked population. Zoom and label visibility are presentation-only.
export function downloadData(format, views, state, rows, extra, translate) {
  if (views.some((v, i) => v.aa && (state.paired || state.tab === i))) {
    alert(translate('AA 引用图可导出署名 PNG。导出 CSV 或 JSON 前请切换到其他任务。'))
    return
  }
  if (
    rows.some((r) => r.org === 'AA') &&
    !confirm(translate('含授权数据衍生结果。仅限本地使用，请勿公开传播。'))
  )
    return
  const result = views.flatMap((v, i) =>
    !v.aa && (state.paired || state.tab === i)
      ? v.eligible.map((p, j) => ({
          ...p,
          chart: i ? '全球' : 'GPT',
          benchmark: v.c.bench,
          unit: v.usd ? 'USD' : 'ratio',
          rank: j + 1,
          budget: v.c.budget,
          inBudget: p.cost <= v.c.budget,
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
        {
          config: rows.some((r) => r.org === 'AA') ? null : state,
          result,
          sourceCheck,
          drilldown: details,
          panels: views.flatMap((v, i) =>
            state.paired || state.tab === i
              ? [
                  {
                    chart: i ? '全球' : 'GPT',
                    benchmark: v.c.bench,
                    unit: v.usd ? 'USD' : 'ratio',
                    calibration: v.calibration,
                    qualification: v.points.map((p) => inspectPoint(p, v, state.w)),
                    unranked: v.points
                      .filter((p) => !v.eligible.includes(p))
                      .map((p) => ({
                        id: p.id,
                        score: p.score,
                        cost: p.cost,
                        grade: p.grade,
                        reasons: p.reasons,
                        overBudget: p.cost != null && p.cost > v.c.budget,
                      })),
                  },
                ]
              : [],
          ),
          records: rows.filter((r) => r.org !== 'AA'),
          excluded: extra,
        },
        null,
        2,
      ),
    )
  const keys = Object.keys(
    result[0] || {
      id: 0,
      score: 0,
      cost: 0,
      chart: '',
      benchmark: '',
      unit: '',
      rank: 0,
      budget: 0,
      inBudget: false,
      front: false,
      sweet: false,
      best: false,
    },
  )
  const quote = (x) => {
    if (x == null) return '""'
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
