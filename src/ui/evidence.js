import radar from '../../data/radar-tasks.json' with { type: 'json' }
import coding from '../../data/code-details.json' with { type: 'json' }

import domains from '../../data/domain-check.json' with { type: 'json' }
import benchy from '../../data/benchy-details.json' with { type: 'json' }

export const details = { radar, coding, domains, benchy }
export const related = (id) => domains.rows.filter((r) => r.id === id || r.baseId === id)
export function observations(id) {
  const rows = []
  for (const r of radar.rows.filter((r) => r.id === id))
    rows.push({
      source: 'Radar 4',
      url: radar.url,
      name: r.task,
      date: r.startedAt,
      value: String(r.raw) + ' / ' + r.max,
      usd: r.usd,
      duration: r.seconds + ' s',
      context: r.modelId + ' · ' + r.effort + ' · ' + radar.round,
    })
  for (const r of coding.rows.filter((r) => r.id === id))
    rows.push({
      source: r.bench,
      url: coding.sources[r.source].url,
      name: r.task ?? r.run,
      date: r.start ?? r.date,
      value:
        r.source === 'bhb'
          ? r.first + '/45 + ' + r.second + '/60'
          : r.timeout
            ? 'Timeout'
            : r.score + ' / 100',
      usd: r.usd,
      duration: r.source === 'bhb' ? r.minutes + ' min' : r.seconds + ' s',
      context: [
        r.modelId,
        r.nativeEffort ?? r.effort,
        r.cli ?? r.tool,
        r.version,
        r.excluded ? 'Excluded' : '',
      ]
        .filter(Boolean)
        .join(' · '),
    })
  for (const item of benchy.rows.filter((r) => r.id === id)) {
    for (const part of item.breakdown)
      rows.push({
        source: 'AI BENCHY',
        url: item.url,
        name: part.name,
        date: benchy.collected.slice(0, 10),
        value: part.score + ' / 10 · n=' + part.total,
        usd: null,
        duration: part.totalMs + ' ms',
        context: item.modelId + ' · ' + item.effort + ' · ' + item.version,
      })
  }
  return rows
}
