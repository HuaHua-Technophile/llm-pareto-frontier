import test from 'node:test'
import { aaView, aaTitle } from '../src/aa.js'
import assert from 'node:assert/strict'
import { records, excluded } from '../catalog.js'
import { details, observations, related } from '../src/ui/evidence.js'
import { initial, makeView } from '../src/state.js'
import { analyze, evaluate } from '../src/engine.js'
import { inspectPoint } from '../src/eligibility.js'
import qualification from '../docs/qualification.json' with { type: 'json' }

const avg = (rows, k) => rows.reduce((s, r) => s + r[k], 0) / rows.length
const near = (x, y, tolerance) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y)
test('VB and Bug Hunt receipts reproduce score, time, price and incomplete runs without creating votes', () => {
  const rows = details.coding.rows
  assert.equal(rows.length, 411)
  assert.equal(new Set(rows.map((x) => x.run)).size, 411)
  assert.equal(rows.filter((x) => x.timeout).length, 6)
  assert.equal(rows.filter((x) => x.source === 'bhb' && x.usd == null).length, 9)
  for (const r of [...records, ...excluded].filter(
    (r) => r.vendor === 'OpenAI' && ['VB v4', 'Bug Hunt Bench'].includes(r.bench),
  )) {
    const g = rows.filter((x) => x.id === r.id && x.bench === r.bench)
    assert.ok(g.every((x) => x.modelId === r.modelId && x.version === r.version && x.tool === r.tool))
    if (r.bench === 'VB v4') {
      assert.equal(g.length, 23)
      assert.ok(g.every((x) => (x.timeout ? x.usd === null && x.score === null : x.usd > 0)))
      if (r.excluded) {
        assert.ok(g.some((x) => x.timeout))
        continue
      }
      near(avg(g, 'score'), r.score, 0.0051)
      near(avg(g, 'usd'), r.usd, 0.000002)
      near(avg(g, 'seconds') / 60, r.minutes, 0.0006)
      if (r.model === 'GPT-6.2 Sol') {
        assert.equal(
          g.reduce((n, x) => n + x.fixed, 0),
          231,
        )
        assert.ok(g.every((x) => x.fixed === x.checks))
      }
    } else {
      assert.equal(g.length, r.repeats)
      assert.ok(g.every((x) => x.fixed === x.first + x.second))
      near((avg(g, 'fixed') * 100) / 105, r.score, 1e-9)
      near(avg(g, 'minutes'), r.minutes, 1e-9)
      if (g.every((x) => x.usd != null)) near(avg(g, 'usd'), r.usd, 1e-9)
      else assert.ok(g.every((x) => x.usd === null))
    }
  }
})
test('category times, missing values, version boundaries, zero scores and independent harnesses', () => {
  for (const r of details.benchy.rows) {
    assert.equal(r.breakdown.length, 11)
    assert.equal(
      r.breakdown.reduce((s, x) => s + x.totalMs, 0),
      r.totalMs,
    )
    assert.equal(
      r.breakdown.reduce((s, x) => s + x.total, 0),
      23,
    )
    near(r.usdSuite / 23, records.find((x) => x.id === r.id && x.org === 'AI BENCHY').usd, 1e-7)
  }
  const data = details.domains.rows
  assert.equal(data.length, 70)
  assert.equal(data.flatMap((x) => x.parts).length, 131)
  for (const x of data) {
    assert.ok(x.evidenceOnly && x.wallMinutes === null && x.fullCost === null)
    assert.ok(x.id.endsWith(' · ' + x.effort) && x.baseId.endsWith(' · ' + x.effort))
    if (x.expected !== x.costCount) assert.equal(x.usd, null)
    if (x.timeCount == null || x.timeCount !== x.n) assert.equal(x.minutes, null)
    if (x.parts.length)
      assert.equal(
        x.parts.reduce((s, p) => s + p.n, 0),
        x.n,
      )
  }
  assert.equal(related('GPT-6.2 Sol · medium').length, 15)
  assert.ok(related('GPT-6.2 Sol · medium').every((x) => x.usd === null && x.costCount === null))
  assert.equal(
    related('GPT-6 Luna · max')
      .flatMap((x) => x.parts)
      .find((p) => p.name === 'Mathematical Sciences').raw,
    0,
  )
  assert.equal(
    related('GPT-6.1 Terra · max')
      .flatMap((x) => x.parts)
      .find((p) => p.name === 'Mathematical Sciences'),
    undefined,
  )
  assert.equal(observations('GPT-6.2 Sol · medium').length, 41)
})
test('frozen gate report exactly follows the active evidence and never admits supplemental items', () => {
  const s = initial(records),
    v = makeView(records, s, 1, evaluate, analyze)
  assert.deepEqual(
    v.points.map((p) => inspectPoint(p, v, s.w)),
    qualification.inspections,
  )
  assert.equal(qualification.totals.coordinates.count, 56)
  assert.equal(qualification.totals.coordinates.checks.sample.failed, 47)
  assert.equal(qualification.totals.coordinates.checks.sources.failed, 36)
  assert.equal(qualification.totals.all.formal, 0)
  assert.equal(v.eligible.length, 20)
})

test('AA keeps pricing evidence separate from unavailable domain coverage', () => {
  const s = initial(records)
  const card = s.cards[1]
  card.bench = aaTitle
  for (const usd of [true, false]) {
    card.usd = usd
    const view = aaView(s, 1, analyze)
    assert.equal(view.eligible.length, 12)
    for (const p of view.points) {
      const info = inspectPoint(p, view, s.w)
      const passes = Object.fromEntries(info.checks.map((c) => [c.key, c.pass]))
      assert.equal(info.formal, false)
      assert.equal(passes.ability, null)
      assert.equal(passes.cost, null)
      assert.equal(passes.observed, false)
      assert.equal(passes.validation, false)
      assert.equal(
        view.evidenceById.get(p.id).costs.length,
        usd || p.id === 'GPT-6.2 Sol · medium' ? 1 : 2,
      )
    }
  }
  s.w.estimates = false
  const blocked = aaView(s, 1, analyze)
  assert.equal(blocked.eligible.length, 0)
  assert.ok(blocked.points.every((p) => blocked.evidenceById.get(p.id).costs.length === 0))
})
