import assert from 'node:assert/strict'
import test from 'node:test'
import { records } from '../catalog.js'
import { aaView, aaTitle, aaRef } from '../src/aa.js'
import { analyze, evaluate } from '../src/engine.js'
import { inspectPoint } from '../src/eligibility.js'
import { initial, makeView, restore } from '../src/state.js'

const rows = records.filter((r) => r.effort !== 'ultra' && !r.excluded)
const byId = Object.groupBy(rows, (r) => r.id)
const ref = 'GPT-6.2 Sol · medium'
const mix = { code: 25, agent: 20, office: 15, general: 15, math: 20, vision: 5 }
const ids = (group) => group.map((r) => r.id).sort()
const sum = (values) => values.reduce((s, x) => s + x, 0)
const near = (x, y) => assert.ok(Number.isFinite(x) && Math.abs(x - y) < 1e-10, x + ' vs ' + y)
const protocol = (r) => JSON.stringify([r.org, r.bench])

// Snapshot-specific oracle. All protocols with a cross-lab overlap >=5 here share
// a single cohort, so no engine calibration or eligibility output is needed.
function auditSnapshot() {
  const scales = Object.values(Object.groupBy(rows.filter((r) => Number.isFinite(r.score)), protocol))
  const connected = scales.filter((g) =>
    scales.some((h) => h[0].org !== g[0].org && ids(g).filter((id) => ids(h).includes(id)).length >= 5),
  )
  const anchorIds = ids(connected[0]).filter((id) => connected.every((g) => ids(g).includes(id)))
  assert.ok(anchorIds.length >= 8)
  const anchors = new Map(
    connected.map((g) => [
      protocol(g[0]),
      g.filter((r) => anchorIds.includes(r.id)).map((r) => r.score),
    ]),
  )
  const prices = new Map(byId[ref].filter((r) => r.usd > 0).map((r) => [protocol(r), r]))
  return Object.entries(byId).map(([id, data]) => {
    const ability = data.filter((r) => anchors.has(protocol(r)) && Number.isFinite(r.score))
    const cost = data.filter((r) => prices.has(protocol(r)) && r.usd > 0)
    const bills = cost.concat(cost.map((r) => prices.get(protocol(r))))
    const evidence = ability.concat(bills)
    function axis(group) {
      const domains = Object.groupBy(group, (r) => r.domain)
      const mass = sum(Object.keys(domains).map((d) => mix[d]))
      const labs = {}
      const banks = {}
      const shares = new Map()
      for (const [domain, items] of Object.entries(domains)) {
        // One benchmark per evaluator within each covered domain in this snapshot.
        assert.equal(new Set(items.map((r) => r.org)).size, items.length)
        const weight = mix[domain] / mass / items.length
        for (const r of items) {
          shares.set(r, weight)
          labs[r.org] = (labs[r.org] || 0) + weight
          const bank = r.family || r.bench
          banks[bank] = (banks[bank] || 0) + weight
        }
      }
      const missing = Object.keys(mix).filter((d) => !domains[d])
      return { labs, banks, shares, coverage: mass / 100, missing }
    }
    const a = axis(ability)
    const c = axis(cost)
    const score = ability.length
      ? sum(
          ability.map((r) => {
            const sample = anchors.get(protocol(r))
            const ranks = sample.map((x) => (r.score === x ? 50 : r.score > x ? 100 : 0))
            return (sum(ranks) * a.shares.get(r)) / sample.length
          }),
        )
      : null
    const multiple = cost.length
      ? cost.reduce((v, r) => v * (r.usd / prices.get(protocol(r)).usd) ** c.shares.get(r), 1)
      : null
    const estimates = bills.filter((r) => r.estimated)
    const checks = {
      ability: ability.length ? a.missing.length === 0 : null,
      cost: cost.length ? c.missing.length === 0 : null,
      org: ability.length ? Math.max(...Object.values(a.labs)) <= 0.25 : null,
      family: ability.length ? Math.max(...Object.values(a.banks)) <= 0.1 : null,
      sources: Object.keys(c.labs).length >= 2,
      anchors: ability.length ? anchorIds.length >= 8 : null,
      sample: evidence.length ? evidence.every((r) => r.n >= 30) : null,
      verified: evidence.length
        ? evidence.every((r) => r.verified === true) && !bills.some((r) => r.excludesFailures)
        : null,
      observed: cost.length ? !estimates.length : null,
    }
    if (estimates.length)
      checks.validation = estimates.every(
        (r) => r.holdoutN >= 10 && Number.isFinite(r.mape) && r.mape >= 0 && r.mape <= 0.2,
      )
    const reasons = []
    if (a.missing.length) reasons.push('能力缺测或未校准 ' + a.missing.join(', '))
    if (c.missing.length) reasons.push('费用缺测或缺同榜参照 ' + c.missing.join(', '))
    if (checks.org === false) reasons.push('评测机构超过 25%')
    if (checks.family === false) reasons.push('题库超过 10%')
    if (!checks.sources) reasons.push('成本来源不足两家')
    if (checks.sample === false) reasons.push('样本不足 30')
    if (checks.verified === false) reasons.push('证据未通过高可信核验')
    if (checks.validation === false) reasons.push('费用估算缺合格留出验证')
    const formal = score !== null && multiple > 0 && Object.values(checks).every(Boolean)
    return { id, a, c, score, cost: multiple, reasons, formal, estimated: !!estimates.length, checks }
  })
}

test('audit every ordinary configuration against independently pooled evidence and formal gates', () => {
  const expected = auditSnapshot()
  const s = initial(rows)
  const view = makeView(rows, s, 1, evaluate, analyze)
  const { points } = view
  assert.deepEqual(ids(points), ids(expected))
  for (const x of expected) {
    const p = points.find((point) => point.id === x.id)
    for (const k of ['score', 'cost']) {
      if (x[k] === null) assert.equal(p[k], null, p.id)
      else near(p[k], x[k])
    }
    near(p.aCoverage, x.a.coverage)
    near(p.cCoverage, x.c.coverage)
    assert.deepEqual(p.missingA, x.a.missing)
    assert.deepEqual(p.missingC, x.c.missing)
    for (const [actual, shares] of [[p.aOrg, x.a.labs], [p.family, x.a.banks], [p.cOrg, x.c.labs]]) {
      assert.deepEqual(Object.keys(actual).sort(), Object.keys(shares).sort(), p.id)
      for (const [key, weight] of Object.entries(shares)) near(actual[key], weight)
    }
    assert.equal(p.estimated, x.estimated, p.id)
    assert.deepEqual([...p.reasons].sort(), x.reasons.sort(), p.id)
    assert.equal(p.formal, x.formal, p.id)
    assert.equal(p.grade, x.score === null || x.cost === null ? 'N/A' : 'D', p.id)
    const audit = inspectPoint(p, view, s.w)
    assert.equal(audit.formal, x.formal, p.id)
    const flags = Object.fromEntries(audit.checks.map((item) => [item.key, item.pass]))
    assert.deepEqual(flags, x.checks, p.id)
    assert.equal(audit.checks.every((item) => item.pass === true), x.formal, p.id)
    for (const item of audit.checks) {
      assert.ok(item.value && item.label)
      if (item.pass !== true) assert.ok(item.need?.trim(), p.id + ' ' + item.key)
    }
  }
  assert.equal(expected.filter((x) => x.formal).length, 0)
})

test('paired budgets include the boundary and never count unknown costs as free', () => {
  const state = initial(rows)
  state.paired = true
  Object.assign(state.cards[0], { within: true, budget: 1, effort: 'medium' })
  Object.assign(state.cards[1], { within: true, budget: 0.5, missingOnly: true })
  const loaded = restore(JSON.stringify(state), rows)
  const expected = auditSnapshot()
  for (const i of [0, 1]) {
    const view = makeView(rows, loaded, i, evaluate, analyze)
    const visible = expected.filter((x) => {
      const r = byId[x.id][0]
      if (!i && (r.vendor !== 'OpenAI' || r.effort !== 'medium')) return false
      if (i && x.score !== null && x.a.coverage === 1 && x.c.coverage === 1) return false
      return x.cost > 0 && x.cost <= (i ? 0.5 : 1)
    })
    const ranked = visible.filter((x) =>
      x.score !== null && Object.keys(x.a.labs).length >= 2 && Object.keys(x.c.labs).length >= 2,
    )
    assert.deepEqual(ids(view.points), ids(visible))
    assert.deepEqual(ids(view.eligible), ids(ranked))
    if (!i) assert.ok(ids(view.eligible).includes(ref))
    loaded.cards[i].budget = 0
    const empty = makeView(rows, loaded, i, evaluate, analyze)
    for (const k of ['points', 'eligible', 'front', 'best']) assert.deepEqual(empty[k], [])
  }
})

test('missing-only distinguishes partial coverage from absent coordinates and complete domains', () => {
  const state = initial(rows)
  state.w.multi = false
  const c = state.cards[1]
  c.bench = 'Legal Research Bench v2'
  c.usd = true
  c.missingOnly = true
  const data = rows.filter((r) => r.bench === c.bench)
  const billed = data.filter((r) => r.usd > 0)
  const unbilled = data.filter((r) => !(r.usd > 0))
  assert.ok(billed.length && unbilled.length)
  const view = () => makeView(rows, state, 1, evaluate, analyze)
  assert.deepEqual(ids(view().points), ids(data))
  assert.deepEqual(ids(view().eligible), ids(billed))
  state.w.ability = { office: 100 }
  state.w.cost = { office: 100 }
  assert.deepEqual(ids(view().points), ids(unbilled))
  assert.deepEqual(view().eligible, [])
  c.within = true
  c.budget = Math.max(...billed.map((r) => r.usd))
  assert.deepEqual(view().points, [])
  c.missingOnly = false
  assert.deepEqual(ids(view().points), ids(billed))
  assert.deepEqual(ids(view().eligible), ids(billed))
})

test('missing-only survives saved settings, and malformed filter flags are rejected', () => {
  const s = initial(rows)
  delete s.cards[0].missingOnly
  s.cards[1].missingOnly = true
  const loaded = restore(JSON.stringify(s), rows)
  assert.equal(loaded.cards[0].missingOnly, false)
  assert.equal(loaded.cards[1].missingOnly, true)
  s.cards[1].missingOnly = 'false'
  assert.throws(() => restore(JSON.stringify(s), rows))
})

test('a complete coding-only combination disappears in missing-only mode', () => {
  const s = initial(rows)
  s.w.ability = { code: 100 }
  s.w.cost = { code: 100 }
  const view = () => makeView(rows, s, 1, evaluate, analyze)
  assert.ok(ids(view().eligible).includes(ref))
  s.cards[1].missingOnly = true
  const filtered = view()
  assert.ok(filtered.points.length)
  assert.ok(!ids(filtered.points).includes(ref))
  assert.deepEqual(filtered.eligible, [])
  s.w.cost = { code: 75, math: 25 }
  s.linked = false
  assert.ok(ids(view().eligible).includes(ref))
  // A tiny positive domain is still required, even when the displayed coverage rounds to 100%.
  s.w.cost = { code: 1e9, math: 1e-8 }
  const tiny = view()
  const point = tiny.eligible.find((p) => p.id === ref)
  assert.deepEqual(point.missingC, ['math'])
  assert.equal(inspectPoint(point, tiny, s.w).checks.find((item) => item.key === 'cost').pass, false)
})

test('the external comparison also excludes unpriced or over-budget rows on both lists', () => {
  const s = initial(rows)
  const budget = aaRef.find((r) => r.id === ref).usd
  Object.assign(s.cards[1], { bench: aaTitle, within: true, budget, usd: true })
  const billed = aaRef.filter((r) => r.usd > 0 && r.usd <= budget)
  const view = aaView(s, 1, analyze)
  assert.deepEqual(ids(view.points), ids(billed))
  assert.deepEqual(ids(view.eligible), ids(billed))
  s.w.estimates = false
  assert.deepEqual(aaView(s, 1, analyze).points, [])
})

// Unit-test fixture only: an exact 10% bank limit and eight common configurations.
// Changing the denominator's evidence must affect the candidate's checks too.
test('the displayed checklist admits an exact boundary and detects reference-only failures', () => {
  for (const [patch, grade, failed] of [
    [{}, 'A', []],
    [{ n: 30 }, 'B', []],
    [{ n: 29 }, 'D', ['sample']],
    [{ verified: false }, 'D', ['verified']],
    [{ excludesFailures: true }, 'D', ['verified']],
    [{ estimated: true }, 'D', ['observed', 'validation']],
    [{ estimated: true, holdoutN: 10, mape: 0.2 }, 'C', ['observed']],
  ]) {
    const fixture = Array.from({ length: 80 }, (_, i) => {
      const suite = i % 10
      const config = Math.floor(i / 10)
      return {
        id: config ? 'candidate-' + config : ref,
        model: 'test-' + config,
        bench: 'suite-' + suite,
        org: 'lab-' + (suite % 5),
        domain: 'code',
        n: 100,
        repeats: 2,
        verified: true,
        score: 10 * config,
        usd: 1 + config,
        ...(i === 0 ? patch : {}),
      }
    })
    const s = initial(fixture)
    s.w.ability = { code: 100 }
    s.w.cost = { code: 100 }
    const view = makeView(fixture, s, 1, evaluate, analyze)
    const p = view.points.find((x) => x.id === 'candidate-1')
    const result = inspectPoint(p, view, s.w)
    assert.equal(result.grade, grade)
    assert.deepEqual(result.checks.filter((x) => x.pass !== true).map((x) => x.key).sort(), failed)
    assert.equal(result.formal, failed.length === 0)
  }
})
