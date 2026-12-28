import test from 'node:test'
import assert from 'node:assert/strict'

import { evaluate, analyze } from '../src/engine.js'
import { initial, restore, toggle, makeView } from '../src/state.js'
import { records as rows } from '../catalog.js'
const view = (s, i = 0) => makeView(rows, s, i, evaluate, analyze)
test('settings reject malformed weight maps but preserve legacy defaults', () => {
  for (const invalid of [[], 5, true, '']) {
    const s = initial(rows)
    s.w.ability = invalid
    assert.throws(() => restore(JSON.stringify(s), rows))
    s.w.ability = initial(rows).w.ability
    s.remember = invalid
    assert.throws(() => restore(JSON.stringify(s), rows))
  }
  const s = initial(rows)
  s.w.multi = 'false'
  assert.throws(() => restore(JSON.stringify(s), rows))
  delete s.w.multi
  assert.equal(restore(JSON.stringify(s), rows).w.multi, true)
})
test('weights round trip, restore, invalid settings and empty axis', () => {
  const s = initial(rows)
  s.cards[0].bench = 'Radar 4'
  s.w.ab['Radar 4'] = 37
  toggle(s, 'ab', 'Radar 4', false)
  assert.equal(view(s).eligible.length, 0)
  const copy = restore(JSON.stringify(s), rows)
  assert.deepEqual(copy, s)
  toggle(copy, 'ab', 'Radar 4', true)
  assert.equal(copy.w.ab['Radar 4'], 37)
  assert.equal(view(copy).eligible.length, 20)
  copy.w.cost.code = -2
  assert.throws(() => restore(JSON.stringify(copy), rows))
})
test('filtering preserves the scores, not the candidate set', () => {
  const s = initial(rows)
  s.cards[0].bench = '综合'
  const a = view(s)
  s.cards[0].effort = 'medium'
  const b = view(s)
  assert.ok(a.eligible.length > b.eligible.length && b.eligible.length)
  for (const p of b.eligible)
    assert.deepEqual(
      p,
      a.eligible.find((q) => p.id === q.id),
    )
})
test('raw USD is a separate exploratory axis and respects exclusions', () => {
  const s = initial(rows)
  Object.assign(s.cards[1], { bench: 'LiveBench Coding', usd: true })
  assert.equal(view(s, 1).eligible.length, 29)
  assert.equal(view(s, 1).eligible[0].cCoverage, 0.25)
  s.cards[1].usd = false
  assert.equal(view(s, 1).eligible.length, 0)
  s.cards[1].usd = true
  s.w.estimates = false
  assert.equal(view(s, 1).eligible.length, 0)
  s.w.estimates = true
  s.mode = '正式'
  assert.equal(view(s, 1).eligible.length, 0)
})
test('snapshot has only the approved GPT effort and version pairs', () => {
  const set = new Set()
  for (const r of rows) {
    const key = JSON.stringify([r.org, r.bench, r.id])
    assert.ok(!set.has(key))
    set.add(key)
    assert.match(r.url, /^https:/)
    if (r.vendor !== 'OpenAI') continue
    assert.match(r.model, /^GPT-6(\.3 Astra|\.2 Sol|\.1 Terra| Luna)( \/|$)/)
    assert.ok(['low', 'medium', 'high', 'xhigh', 'max', 'ultra'].includes(r.effort))
    if (r.effort === 'ultra') assert.equal(r.bench, 'Radar 4')
  }
})
