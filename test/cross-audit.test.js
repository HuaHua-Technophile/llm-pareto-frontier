import assert from 'node:assert/strict'
import test from 'node:test'
import { records } from '../catalog.js'
import { evaluate, analyze, sensitivity } from '../src/engine.js'
import { aaPoints, aaRef } from '../src/aa.js'
import { initial, makeView, restore, toggle } from '../src/state.js'

const reference = 'GPT-6.2 Sol · medium'
const rows = records.filter((r) => r.effort !== 'ultra')
const ids = (xs) => xs.map((x) => x.id).sort()
const total = (xs) => xs.reduce((a, x) => a + x, 0)
const near = (a, b) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < 1e-9, a + ' vs ' + b)

test('research defaults and independent filter settings survive serialization', () => {
  const s = initial(rows)
  const defaults = { general: 15, math: 20, code: 25, agent: 20, office: 15, vision: 5 }
  assert.deepEqual(s.w.ability, defaults)
  assert.deepEqual(s.w.cost, defaults)
  s.linked = false
  s.paired = true
  s.w.cost.code = 87
  toggle(s, 'cost', 'code', false)
  Object.assign(s.cards[0], { effort: 'low', budget: 0 })
  Object.assign(s.cards[1], { effort: 'medium', budget: 1 })
  const loaded = restore(JSON.stringify(s), rows)
  assert.equal(loaded.paired, true)
  assert.deepEqual(loaded.cards, s.cards)
  toggle(loaded, 'cost', 'code', true)
  assert.equal(loaded.w.cost.code, 87)
  assert.deepEqual(loaded.w.ability, defaults)
  const panels = [0, 1].map((i) => makeView(rows, loaded, i, evaluate, analyze))
  assert.deepEqual(panels[0].best, [])
  assert.ok(panels[1].best.length)
  assert.deepEqual(panels[0].calibration, panels[1].calibration)
  for (const [i, panel] of panels.entries()) {
    assert.ok(panel.eligible.length)
    assert.ok(panel.eligible.every((p) => p.effort === s.cards[i].effort))
  }
})

test('AA axis switches preserve availability of the opposite mixed scenario', () => {
  const s = initial(rows)
  const base = makeView(rows, s, 1, evaluate, analyze).eligible
  const overlap = base.filter((p) => aaRef.some((q) => q.id === p.id)).length
  assert.ok(overlap > 0)
  for (const disabled of ['ao', 'co']) {
    const { w } = initial(rows)
    w[disabled].AA = 0
    const result = sensitivity(rows, w, 1, aaPoints(w))
    const counts = Object.fromEntries(result.combinations.map((c) => [c.name, c.available]))
    assert.equal(counts['AA × AA'], 0)
    assert.equal(counts['AA × 综合'], disabled === 'ao' ? 0 : overlap)
    assert.equal(counts['综合 × AA'], disabled === 'co' ? 0 : overlap)
    assert.equal(counts['综合 × 综合'], base.length)
  }
})

test('an unanchored USD task retains missing bills and has no ratio fallback', () => {
  const s = initial(rows)
  const c = s.cards[1]
  c.bench = 'Legal Research Bench v2'
  const data = rows.filter((r) => r.bench === c.bench)
  assert.ok(data.some((r) => r.usd == null))
  assert.ok(data.some((r) => r.usd > 0))
  const panel = () => makeView(rows, s, 1, evaluate, analyze)
  assert.deepEqual(panel().eligible, [])
  c.usd = true
  assert.deepEqual(ids(panel().eligible), ids(data.filter((r) => r.usd > 0)))
  for (const p of panel().points) {
    const raw = data.find((r) => r.id === p.id)
    assert.equal(p.score, raw.score)
    assert.equal(p.cost, raw.usd ?? null)
  }
  s.w.cost.office = 0
  assert.deepEqual(panel().eligible, [])
})

// The five directly anchored protocols each have one benchmark per lab.
// Rebuild their common cohort from the raw snapshot, without using calibration outputs.
test('real evidence: refit percentiles, axis shares and costs after each lab removal', () => {
  const anchors = rows.filter((r) => r.id === reference)
  assert.equal(anchors.length, 5)
  for (const removed of [null, ...anchors.map((r) => r.org)]) {
    const w = initial(rows).w
    w.ao.VulcanBench = 60
    w.co.VulcanBench = 20
    if (removed) w.ao[removed] = w.co[removed] = 0
    const refs = anchors.filter((r) => r.org !== removed)
    const data = rows.filter((r) => refs.some((b) => b.org === r.org && b.bench === r.bench))
    const byId = Object.groupBy(data, (r) => r.id)
    const shared = Object.values(byId).filter((g) => g.length === refs.length)
    const columns = Object.groupBy(shared.flat(), (r) => r.bench)
    const { points, calibration } = evaluate(rows, w)
    for (const c of calibration.filter((c) => c.reference)) {
      assert.deepEqual(c.reference, ids(shared.map((g) => g[0])))
      assert.notEqual(c.org, removed)
    }
    for (const p of points) {
      const g = byId[p.id]
      if (!g) {
        assert.equal(p.cost, null)
        assert.equal(p.score, null)
        continue
      }
      const groups = Object.groupBy(g, (r) => r.domain)
      const mass = total(Object.keys(groups).map((k) => w.ability[k]))
      near(p.aCoverage, mass / 100)
      near(p.cCoverage, mass / 100)
      let score = 0
      let cost = 1
      for (const r of g) {
        const portion = (labs) =>
          ((w.ability[r.domain] / mass) * labs[r.org]) / total(groups[r.domain].map((x) => labs[x.org]))
        const a = portion(w.ao)
        const c = portion(w.co)
        near(p.aOrg[r.org], a)
        near(p.cOrg[r.org], c)
        const ranks = columns[r.bench].map((x) => Math.sign(r.score - x.score))
        score += a * 50 * (1 + total(ranks) / ranks.length)
        cost *= (r.usd / refs.find((b) => b.org === r.org).usd) ** c
      }
      near(p.score, score)
      near(p.cost, cost)
      assert.equal(p.formal, false)
    }
    const usable = points.filter((p) => p.cost > 0 && Number.isFinite(p.score))
    const frontier = usable.filter((p) =>
      usable.every(
        (q) => q.cost > p.cost || q.score < p.score || (q.cost === p.cost && q.score === p.score),
      ),
    )
    for (const budget of [0, 1, ...frontier.map((p) => p.cost)]) {
      const feasible = usable.filter((p) => p.cost <= budget)
      const top = Math.max(...feasible.map((p) => p.score))
      const ties = feasible.filter((p) => p.score === top)
      const cheapest = Math.min(...ties.map((p) => p.cost))
      const actual = analyze(usable, budget)
      assert.deepEqual(ids(actual.front), ids(frontier))
      assert.deepEqual(ids(actual.best), ids(ties.filter((p) => p.cost === cheapest)))
    }
  }
})

// Synthetic boundary conditions only. None of these rows enter the application or its exports.
test('an exact half-price workload is admitted at 0.5× but not the preceding double', () => {
  const target = 'GPT-6.2 Sol · low'
  const refs = rows.filter((r) => r.id === reference)
  const fixture = rows.map((r) => {
    if (r.id !== target) return r
    const ref = refs.find((b) => b.bench === r.bench && b.org === r.org)
    return { ...r, usd: ref.usd / 2 }
  })
  const p = evaluate(fixture, initial(rows).w).points.find((x) => x.id === target)
  assert.equal(p.cost, 0.5)
  assert.deepEqual(ids(analyze([p], 0.5).best), [target])
  assert.deepEqual(analyze([p], 0.5 - Number.EPSILON / 4).best, [])
})

test('reference evidence limits every ratio that depends on it', () => {
  const fixture = Array.from({ length: 12 }, (_, b) =>
    Array.from({ length: 8 }, (_, j) => ({
      id: j ? 'case' + j : reference,
      model: 'case' + j,
      org: 'lab' + (b % 4),
      bench: 'suite' + b,
      domain: 'code',
      n: 100,
      repeats: 2,
      score: 10 * j,
      usd: (j + 1) * (b + 1),
      verified: true,
    })),
  ).flat()
  const w = { ...initial(fixture).w, ability: { code: 1 }, cost: { code: 1 } }
  for (const [patch, expected] of [
    [{}, 'A'],
    [{ repeats: 1 }, 'B'],
    [{ n: 99 }, 'B'],
    [{ n: 29 }, 'D'],
    [{ verified: false }, 'D'],
    [{ excludesFailures: true }, 'D'],
    [{ estimated: true }, 'D'],
    [{ estimated: true, holdoutN: 9, mape: 0.2 }, 'D'],
    [{ estimated: true, holdoutN: 10, mape: 0.21 }, 'D'],
    [{ estimated: true, holdoutN: 10, mape: 0.2 }, 'C'],
  ]) {
    const changed = fixture.map((r) => (r.id === reference ? { ...r, ...patch } : r))
    const p = evaluate(changed, w).points.find((p) => p.id === 'case1')
    near(p.cost, 2)
    assert.equal(p.grade, expected, JSON.stringify(patch))
  }
})
