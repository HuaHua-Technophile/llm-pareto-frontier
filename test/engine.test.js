import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, analyze, sensitivity } from '../src/engine.js'

const base = 'GPT-6.2 Sol · medium'
const fixture = []
for (let j = 0; j < 12; j++)
  for (let i = 0; i < 10; i++)
    fixture.push({
      id: i ? 'cfg' + i : base,
      effort: 'medium',
      model: 'unit' + i,
      domain: j % 2 ? 'agent' : 'code',
      org: 'lab' + (j % 4),
      bench: 'B' + j,
      score: 10 + 7 * i + j,
      usd: (i + 1) * (j + 1),
      n: 120,
      repeats: 2,
      verified: true,
      success: 60,
      estimated: false,
    })
const all = (key) => Object.fromEntries(fixture.map((r) => [r[key], 100]))
const w = {
  ability: { code: 50, agent: 50 },
  cost: { code: 50, agent: 50 },
  ao: all('org'),
  co: all('org'),
  ab: all('bench'),
  cb: all('bench'),
  estimates: true,
}
const close = (v, x) => assert.ok(Math.abs(v - x) < 1e-10, v + ' vs ' + x)
const first = (rows = fixture, opts = w) => evaluate(rows, opts).points[0]

test('formal tiers check post-normalization weights, concentration and coverage', () => {
  const p = first()
  assert.equal(p.grade, 'A')
  assert.equal(p.cost, 1)
  close(p.score, 5)
  close(p.aHHI, 0.25)
  close(p.cOrg.lab1, 0.25)
  close(p.aw.B2, 1 / 12)
  assert.equal(p.successCost.B0, 4)
  assert.equal(first(fixture.map((r) => ({ ...r, n: 50 }))).grade, 'B')
  assert.equal(
    first(fixture.map((r) => ({ ...r, estimated: true, holdoutN: 30, mape: 0.13 }))).grade,
    'C',
  )
  assert.equal(first(fixture.map((r) => ({ ...r, estimated: true }))).grade, 'D')
  const missing = first(
    fixture.filter((r) => r.id !== base || r.domain === 'code'),
    { ...w, ability: { code: 70, agent: 30 } },
  )
  assert.equal(missing.grade, 'D')
  close(missing.aCoverage, 0.7)
  assert.equal(missing.domains.agent, undefined)
  assert.equal(first(fixture.map((r) => ({ ...r, family: 'shared' }))).grade, 'D')
  assert.equal(first(fixture, { ...w, ab: { ...w.ab, B0: 1e300 } }).grade, 'D')
})
test('no imputation for disabled inputs, zero dollars, unavailable reference or zero successes', () => {
  assert.equal(first(fixture, { ...w, ao: {} }).score, null)
  assert.equal(first(fixture, { ...w, cb: {} }).cost, null)
  assert.equal(first(fixture.filter((r) => r.id !== base)).cost, null)
  assert.equal(first(fixture.map((r) => ({ ...r, usd: 0, success: 0 }))).successCost.B1, null)
  assert.equal(first(fixture.map((r) => ({ ...r, usd: 0 }))).cost, null)
  assert.equal(
    first(
      fixture.map((r) => ({ ...r, estimated: true })),
      { ...w, estimates: false },
    ).cost,
    null,
  )
})
test('mirrors deduplicate, source exclusion refits, direct workload ratios use geometric mean', () => {
  const mirror = fixture.map((r) => ({ ...r, org: 'copy', originOrg: r.org }))
  assert.deepEqual(first([...fixture, ...mirror]), first())
  const rows = fixture.map((r) =>
    r.id === 'cfg1' ? { ...r, usd: r.usd * (r.domain === 'agent' ? 2 : 0.5) } : r,
  )
  const { points } = evaluate(rows, { ...w, cost: { code: 75, agent: 25 } })
  close(points.find((p) => p.id === 'cfg1').cost, Math.sqrt(2))
  const result = sensitivity([...fixture, ...mirror], w, 1)
  assert.equal(result.removed.find((s) => s.name === 'lab1').formal, 0)
  assert.equal(result.baseline.spearman, 1)
  assert.equal(result.combinations[0].n, 0)
  assert.equal(result.combinations[0].jaccard, null)
})
test('tied points survive, cost boundary included, empty set and flat front have no knee', () => {
  const points = [
    [1, 2],
    [1, 2],
    [1, 1],
    [4, 2],
    [3, 3],
    [10, 3.1],
  ].map(([cost, score], id) => ({ cost, score, id }))
  const r = analyze(points, 1)
  assert.deepEqual(
    r.front.map((p) => p.id),
    [0, 1, 4, 5],
  )
  assert.deepEqual(
    r.best.map((p) => p.id),
    [0, 1],
  )
  assert.equal(r.knees[0].id, 4)
  assert.deepEqual(analyze([], 0), { front: [], best: [], knees: [] })
  assert.deepEqual(analyze(points.slice(0, 3), 0).knees, [])
})

test('per-success denominators respect exclusions and all attempts', () => {
  const rows = [{ ...fixture[0], n: 66, repeats: 5, success: 39, usd: 0.04687878787878788 }]
  close(first(rows).successCost.B0, 15.47 / 39)
  for (const patch of [
    { excluded: true },
    { excludesFailures: true },
    { success: 331 },
    { success: null },
  ]) {
    assert.equal(first([{ ...rows[0], ...patch }]).successCost.B0, null)
  }
})

test('independent single-task panel does not manufacture a bridge or pool subagent costs', () => {
  const unpriced = fixture.filter((r) => r.id !== base && r.bench === 'B0')
  const obj = evaluate(unpriced, w)
  assert.equal(obj.calibration[0].mode, '原分')
  assert.equal(obj.points[0].grade, 'N/A')
  assert.equal(obj.points[0].cost, null)
  assert.equal(obj.points[0].score, unpriced[0].score)
  const ultra = fixture.map((r) => ({ ...r, id: r.id + ' child', effort: 'ultra', fullCost: null }))
  assert.deepEqual(
    sensitivity(fixture, w, 1).baseline,
    sensitivity(fixture.concat(ultra), w, 1).baseline,
  )
})
