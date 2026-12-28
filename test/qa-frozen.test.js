import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { records, reviews, excluded } from '../catalog.js'
import { initial, makeView, restore, presets, vector } from '../src/state.js'
import { aaTitle, aaView, aaPoints } from '../src/aa.js'
import { evaluate, analyze, sensitivity } from '../src/engine.js'

// Frozen after the 2026-12-27 Radar/VB refresh and research weight audit. Round only for cross-platform Math.log/exp variance.
const digest = (x) =>
  createHash('sha256')
    .update(JSON.stringify(x, (_, v) => (typeof v === 'number' ? v.toPrecision(13) : v)))
    .digest('hex')

test('Independent-source frozen evidence and reproducible 1x decision report', () => {
  const published = JSON.parse(readFileSync(new URL('../docs/audit.json', import.meta.url)))
  const { w, budget } = published
  const { calibration, points } = evaluate(
    records.filter((r) => r.effort !== 'ultra' || r.fullCost),
    w,
  )
  const report = {
    w,
    budget,
    calibration,
    points,
    ...sensitivity(records, w, budget, aaPoints(w)),
    externalReference: published.externalReference,
  }
  assert.equal(digest(report), digest(published))
  assert.equal(digest(published), '75b0ab7df17def3e20fa4db4f4bf7b3cdeccb1cf2182bc424c443abde77a5a64')
  assert.equal(
    digest([records, reviews, excluded]),
    '10cebe575becf46dd1ec24e6402ae6225d3633f6c01016c1c228f4997527ccfd',
  )
  assert.equal(points.length, 94)
  assert.equal(points.filter((p) => p.grade === 'D').length, 56)
  assert.equal(points.filter((p) => p.formal).length, 0)
  assert.equal(report.baseline.n, 20)
  assert.equal(reviews.length, 50)
})

test('Independent-source frozen GPT/global output across tasks, units, presets, trust and eligibility modes', () => {
  const output = []
  function pair(state) {
    const s = restore(JSON.stringify(state), records)
    output.push(
      [0, 1].map((i) => {
        const { subset, ...result } =
          s.cards[i].bench === aaTitle
            ? aaView(s, i, analyze)
            : makeView(records, s, i, evaluate, analyze)
        return result
      }),
    )
  }
  for (const bench of Object.keys(initial(records).w.ab)) {
    for (const usd of [true, false]) {
      const state = initial(records)
      state.cards.forEach((c) => Object.assign(c, { bench, usd }))
      pair(state)
    }
  }
  for (const [preset, values] of Object.entries(presets)) {
    const s = initial(records)
    s.preset = preset
    s.w.ability = vector(values)
    for (const mode of ['正式', '扩展', '探索']) {
      s.mode = mode
      for (const multi of [true, false]) {
        s.w.multi = multi
        pair(s)
      }
    }
  }
  for (const options of [
    { strict: true },
    { estimates: false },
    { ability: vector([0, 0, 0, 0, 0, 0]) },
  ]) {
    const s = initial(records)
    Object.assign(s.w, options)
    pair(s)
  }
  assert.equal(digest(output), 'b45a7c3a8a5f7d301f60f4ffef901db94ccbbc2e068b1bfb417aca9c02875f34')
})

test('source verification describes exactly this snapshot and preserves upstream changes', () => {
  const check = JSON.parse(readFileSync(new URL('../docs/source-check.json', import.meta.url)))
  assert.equal(check.incomplete, false)
  assert.equal(check.reports.length, new Set(records.map(r => r.org)).size)
  for (const file of check.snapshot) {
    const bytes = readFileSync(new URL('../' + file.file, import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256)
    assert.equal(JSON.parse(bytes).length, file.count)
  }
  for (const source of check.reports) {
    const expected = records.filter(r => r.org === source.org).length
    assert.ok(expected > 0)
    assert.equal(source.matched, expected)
    assert.equal(source.conflicts.length + source.unavailable.length + source.differentBatch.length, 0)
    assert.ok(source.inputs.every(input => input.url.startsWith('https://') && input.http === 200))
  }
  assert.equal(check.reviewRequired, true)
  assert.ok(check.reports.some(source => source.resultsChanged))
})
