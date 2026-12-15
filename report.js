import { mkdirSync, writeFileSync } from 'node:fs'
import { aaTitle, aaDate, aaPoints } from './src/aa.js'
import { sensitivity, evaluate } from './src/engine.js'

import { records } from './catalog.js'
const enabled = (key) => Object.fromEntries(records.map((r) => [r[key], 100]))
const ability = { code: 30, agent: 30, office: 15, general: 10, math: 10, vision: 5 }
const w = {
  ability,
  cost: ability,
  ao: enabled('org'),
  co: enabled('org'),
  ab: enabled('bench'),
  cb: enabled('bench'),
  estimates: true,
  multi: true,
}
w.ao.AA = w.co.AA = 100
w.ab[aaTitle] = w.cb[aaTitle] = 100
const result = sensitivity(records, w, 1, aaPoints(w))
result.externalReference = {
  title: aaTitle,
  date: aaDate,
  commonOnly: true,
  costBasis: 'Cost per Task · Sol medium = 1×',
}
const { calibration, points } = evaluate(
  records.filter((r) => r.effort !== 'ultra' || r.fullCost),
  w,
)
mkdirSync('docs', { recursive: true })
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
