import { fields } from '../state.js'
import { records } from './data'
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

export function licensed(raw) {
  const list = JSON.parse(raw)
  if (!Array.isArray(list) || !list.length || list.length > 3000) throw Error('需要记录数组')
  const seen = new Set()
  for (const r of list) {
    if (
      !r ||
      !['model', 'effort', 'vendor', 'region', 'bench', 'url', 'id', 'domain'].every(
        (k) => typeof r[k] === 'string',
      ) ||
      !Number.isSafeInteger(r.repeats) ||
      r.repeats < 1 ||
      (r.success != null &&
        (!Number.isSafeInteger(r.success) || r.success < 0 || r.success > r.n * r.repeats))
    )
      throw Error('模型、轮次或成功数格式错误')
    if (
      r.org !== 'AA' ||
      !Object.hasOwn(fields, r.domain) ||
      !/^AA [\w .-]{1,75}$/.test(r.bench) ||
      !/^https:\/\/(www\.)?artificialanalysis\.ai\//.test(r.url) ||
      r.id !== r.model + ' · ' + r.effort ||
      !Number.isFinite(r.score) ||
      r.score < 0 ||
      r.score > 100 ||
      !(Number.isFinite(r.usd) && r.usd > 0) ||
      (r.totalUsd != null && !(Number.isFinite(r.totalUsd) && r.totalUsd > 0)) ||
      !Number.isSafeInteger(r.n) ||
      !Number.isSafeInteger(r.n * r.repeats) ||
      r.n < 1 ||
      r.originOrg ||
      r.originBench
    )
      throw Error('AA 记录无效')
    // One observation per configuration and benchmark. The raw USD view
    // reads the first match while the scoring map would keep the last.
    const key = JSON.stringify([r.id, r.bench])
    if (seen.has(key)) throw Error('AA 记录无效')
    seen.add(key)
    if (
      (r.vendor === 'OpenAI' || /^gpt/i.test(r.model)) &&
      !records.some((p) => p.id === r.id && r.effort !== 'ultra')
    )
      throw Error('GPT 配置超出范围')
    r.verified = false
    r.estimated = true
  }

  return records.concat(list)
}
