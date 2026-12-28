import { mkdirSync, writeFileSync } from 'node:fs'
import { aaTitle, aaDate, aaPoints } from './src/aa.js'
import { sensitivity, evaluate } from './src/engine.js'

import { records } from './catalog.js'
import { inspectPoint } from './src/eligibility.js'
import { initial } from './src/state.js'
const { w } = initial(records)
const result = sensitivity(records, w, 1, aaPoints(w))
result.externalReference = {
  title: aaTitle,
  date: aaDate,
  commonOnly: true,
  costBasis: 'Cost per Task · Sol medium = 1×',
}
const { calibration, points, evidenceById } = evaluate(
  records.filter((r) => r.effort !== 'ultra' || r.fullCost),
  w,
)
mkdirSync('docs', { recursive: true })
const view = { calibration, evidenceById, c: { bench: '综合' } }
const inspections = points.map((p) => inspectPoint(p, view, w))
const populations = {
  all: inspections,
  coordinates: inspections.filter((p) => p.grade !== 'N/A'),
  multi: inspections.filter((p) => result.baseline.ranking.includes(p.id)),
}
const totals = Object.fromEntries(
  Object.entries(populations).map(([k, group]) => {
    const checks = Object.groupBy(
      group.flatMap((x) => x.checks),
      (x) => x.key,
    )
    return [
      k,
      {
        count: group.length,
        formal: group.filter((x) => x.formal).length,
        checks: Object.fromEntries(
          Object.entries(checks).map(([gate, rows]) => [
            gate,
            {
              label: rows[0].label,
              passed: rows.filter((x) => x.pass === true).length,
              failed: rows.filter((x) => x.pass === false).length,
              unknown: rows.filter((x) => x.pass === null).length,
              notApplicable: group.length - rows.length,
            },
          ]),
        ),
      },
    ]
  }),
)
writeFileSync('docs/qualification.json', JSON.stringify({ totals, inspections }, null, 2) + '\n')
writeFileSync(
  'docs/audit.json',
  JSON.stringify({ w, budget: 1, calibration, points, ...result }, null, 2) + '\n',
)
console.log(
  'docs/audit.json',
  result.baseline.n,
  'of',
  result.baseline.total,
  'ordinary configurations with both axes',
)
