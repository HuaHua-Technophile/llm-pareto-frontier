export function save(name, data) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export function downloadData(format, views, state, rows, extra, translate) {
  if (views.some((v, i) => v.aa && state.tab === i)) {
    alert(translate('AA 引用图可导出署名 PNG。导出 CSV 或 JSON 前请切换到其他任务。'))
    return
  }
  if (
    rows.some((r) => r.org === 'AA') &&
    !confirm(translate('含授权数据衍生结果。仅限本地使用，请勿公开传播。'))
  )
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
        {
          config: rows.some((r) => r.org === 'AA') ? null : state,
          result,
          records: rows.filter((r) => r.org !== 'AA'),
          excluded: extra,
        },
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
