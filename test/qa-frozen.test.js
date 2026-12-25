import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { records, reviews, excluded } from '../catalog.js'
import { initial, makeView, restore, presets, vector } from '../src/state.js'
import { aaTitle, aaView, aaPoints } from '../src/aa.js'
import { evaluate, analyze, sensitivity } from '../src/engine.js'

// Frozen after the 2026-12-25 evaluator audit. Round only for cross-platform Math.log/exp variance.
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
  assert.equal(digest(published), '5f8c31c7bb8eabad494143d4a2b05b852f452a280d4a756eb5e3df9218ec199e')
  assert.equal(
    digest([records, reviews, excluded]),
    '7a6f2bef913e6867bd9753b88f2cfa49c2b345437606fbe58df3c5cbb18a0bef',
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
  assert.equal(digest(output), 'f75eaf02de0028879c4267a04cbe1cc3422620020a7702ed32f84e292662d2d4')
})
