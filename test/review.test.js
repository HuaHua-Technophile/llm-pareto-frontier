import test from 'node:test'
import assert from 'node:assert/strict'
import { reviews, records } from '../catalog.js'
import { aaTitle, aaPoints, aaView } from '../src/aa.js'
import { initial, restore, makeView } from '../src/state.js'
import { analyze, evaluate, sensitivity } from '../src/engine.js'

test('all 50 requested review entries have distinct identities and independent checks', () => {
  const requested =
    "Artificial Analysis Intelligence Index|LiveBench|Vals AI|HELM|Humanity’s Last Exam|HLE-Diamond|GPQA Diamond|Epoch AI|FrontierMath|ARC-AGI-2|ARC-AGI-3|CritPt|AA Coding Agent Index|Terminal-Bench|Terminal-Bench Science|SWE-bench Pro|SWE-bench Verified|SWE-Atlas|ProgramBench|FrontierCode|Bug Hunt Bench|VulcanBench|LiveCodeBench|TestSuiteBench|Multi-SWE-bench|Agents' Last Exam|GDPval|GDPval-AA|Tau-Bench 系列|Toolathlon|AutomationBench|BrowseComp|SRE Bench|OSWorld|WebArena|Vals Index|Finance Agent Bench|Legal Research Bench|Tax Agent Bench|Excel Modeling Benchmark|Code Migration|GDP.pdf|AA-Briefcase|MakoBench|AI BENCHY|AllBenched|UnifyBench|BenchLM|Codex Radar|LMArena".split(
      '|',
    )
  assert.deepEqual(reviews.map((r) => r.name).sort(), requested.sort())
  for (const r of reviews) {
    assert.equal(new URL(r.url).protocol, 'https:')
    assert.ok(r.ability && r.cost && r.decision && r.date && r.access)
  }
})
test('AA reference is separate, effort-specific, shareable and suppressible', () => {
  const s = initial(records)
  s.cards.forEach((c) => {
    c.bench = aaTitle
    c.usd = true
  })
  const copy = restore(JSON.stringify(s), records)
  assert.deepEqual(
    [0, 1].map((i) => aaView(copy, i, analyze).eligible.length),
    [8, 12],
  )
  const before = evaluate(records, copy.w)
  copy.w.ab[aaTitle] = 0
  assert.equal(aaView(copy, 1, analyze).eligible.length, 0)
  assert.deepEqual(evaluate(records, copy.w), before)
  copy.w.ab[aaTitle] = 100
  copy.w.co.AA = 0
  assert.equal(aaView(copy, 1, analyze).eligible.length, 0)
  assert.ok(aaPoints(copy.w).every((r) => r.cost === null && r.score > 0))
})
test('five boards share ten configurations and four scenarios match eight labels', () => {
  const s = initial(records)
  const active = records.filter((r) => r.effort !== 'ultra')
  const cal = evaluate(active, s.w).calibration.filter((c) => c.reference)
  assert.equal(cal.length, 5)
  assert.ok(cal.every((c) => c.reference.length === 10))
  const audit = sensitivity(records, s.w, 1, aaPoints(s.w))
  assert.equal(audit.baseline.n, 20)
  assert.ok(audit.combinations.every((r) => r.common === 8 && r.best[0] === 'GPT-6.2 Sol · medium'))
  assert.equal(audit.combinations[0].jaccard, 5 / 7)
  assert.equal(audit.removed.find((r) => r.name === 'AA').jaccard, 1)
  s.cards[1].bench = '综合'
  s.cards[1].usd = false
  assert.equal(makeView(records, s, 1, evaluate, analyze).eligible.length, 20)
  s.w.multi = false
  assert.equal(makeView(records, s, 1, evaluate, analyze).eligible.length, 56)
})
test('all six Vals suites retain valid scores separately from incomplete bills', () => {
  const data = records.filter((r) => r.org === 'Vals AI')
  assert.equal(new Set(data.map((r) => r.bench)).size, 6)
  assert.equal(data.filter((r) => r.usd === null && r.score > 0).length, 9)
  assert.ok(data.every((r) => r.usd == null || r.measured === r.expected))
})
