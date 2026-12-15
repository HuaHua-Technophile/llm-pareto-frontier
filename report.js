import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { sensitivity, evaluate } from './src/engine.js'

const records = ['core', 'global'].flatMap((name) =>
  JSON.parse(readFileSync(new URL('./data/' + name + '.json', import.meta.url))),
)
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
}
const result = sensitivity(records, w, 1)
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
