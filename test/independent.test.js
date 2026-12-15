import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluate, analyze } from '../src/engine.js'

const records = JSON.parse(readFileSync(new URL('../data/core.json', import.meta.url)))
const reference = 'GPT-6.2 Sol · medium'
const near = (a, b) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < 1e-9, a + ' != ' + b)
const keys = (rows) => rows.map((x) => x.id).sort()
const sum = (list) => list.reduce((a, b) => a + b, 0)
const midpoint = (x, sample) => {
  const sorted = [...sample, x].sort((a, b) => a - b)
  return (50 * (sorted.indexOf(x) + sorted.lastIndexOf(x))) / sample.length
}

// Quadratic oracle compares every pair without a skyline scan.
function checkFront(points, budget) {
  const actual = analyze(points, budget)
  const valid = points.filter((p) => p.cost > 0 && Number.isFinite(p.score))
  const expected = valid.filter(
    (p) =>
      !valid.some(
        (q) => q.cost <= p.cost && q.score >= p.score && (q.cost !== p.cost || q.score !== p.score),
      ),
  )
  const feasible = valid.filter((p) => p.cost <= budget)
  const peak = Math.max(...feasible.map((p) => p.score))
  const ties = feasible.filter((p) => p.score === peak)
  const min = Math.min(...ties.map((p) => p.cost))
  assert.deepEqual(keys(actual.front), keys(expected))
  assert.deepEqual(keys(actual.best), keys(ties.filter((p) => p.cost === min)))
}

test('independent calibration, score and geometric cost on the released two-suite sample', () => {
  const raw = Object.groupBy(records, (r) => r.id)
  const overlap = Object.values(raw).filter((rows) => rows.length === 2)
  const columns = Object.groupBy(overlap.flat(), (r) => r.bench)
  const organizations = { 'Codex Radar': 1, VulcanBench: 1 }
  const suites = { 'VB v4': 1, 'Radar 4': 1 }
  const weights = {
    ability: { vision: 30, code: 70 },
    cost: { vision: 60, code: 40 },
    ao: organizations,
    co: organizations,
    ab: suites,
    cb: suites,
    estimates: true,
  }
  const { points, calibration } = evaluate(records, weights)
  const predict = (r, omit) =>
    midpoint(
      r.score,
      columns[r.bench].filter((s) => !omit || r.id !== s.id).map((s) => s.score),
    )
  const err =
    sum(overlap.map(([a, b]) => Math.abs(predict(a, true) - predict(b, true)))) / overlap.length
  for (const series of calibration) {
    assert.equal(series.anchors, overlap.length)
    near(series.mae, err)
  }
  for (const p of points) {
    let score = 0,
      ratio = 1
    for (const r of raw[p.id]) {
      const a = raw[p.id].length === 1 ? 1 : weights.ability[r.domain] / 100
      const c = raw[p.id].length === 1 ? 1 : weights.cost[r.domain] / 100
      near(p.aw[r.bench], a)
      near(p.cw[r.bench], c)
      score += predict(r, false) * a
      ratio *= (r.usd / raw[reference].find((x) => x.bench === r.bench).usd) ** c
      if (r.success > 0) near(p.successCost[r.bench], (r.n * r.usd) / r.success)
    }
    near(p.score, score)
    near(p.cost, ratio)
    assert.equal(p.formal, false)
  }
  for (const budget of [0, 1, Infinity, ...points.map((p) => p.cost)]) checkFront(points, budget)
})

test('independent effective caps after missing evidence and repeated question banks', () => {
  const rows = [],
    orgs = {},
    banks = {}
  for (let lab = 0; lab < 5; lab++)
    for (let i = 0; i < 4; i++) {
      const org = 'lab' + lab,
        bench = 'bank' + ((2 * lab + i) % 10)
      orgs[org] = 1
      banks[bench] = 1
      for (let j = 0; j < 12; j++) {
        const id = j === 0 ? reference : 'fixture' + j

        rows.push({
          org,
          bench,
          id,
          domain: 'code',
          score: 20 + 5 * j,
          usd: 1 + lab + j,
          n: 100,
          verified: true,
          repeats: 2,
          model: id,
          effort: 'medium',
        })
      }
    }
  for (const missing of [true, false])
    for (const factor of [1, 1.5, 4]) {
      const ao = { ...orgs, lab1: factor }
      const config = { ao, co: orgs, ab: banks, cb: banks, ability: { code: 1 }, cost: { code: 1 } }
      const { points, calibration } = evaluate(
        rows.filter((r) => !(missing && r.id === 'fixture11' && r.org === 'lab0')),
        config,
      )
      for (const series of calibration) assert.equal(series.anchors, missing ? 11 : 12)
      for (const p of points) {
        const priced = rows.filter(
          (r) => r.id === p.id && !(missing && p.id === 'fixture11' && r.org === 'lab0'),
        )
        // Keep all five labs on the 11 common anchors. Only fixture11 loses lab 0.
        const group = priced
        const total = sum(group.map((r) => ao[r.org]))
        const share = (rs) => sum(rs.map((r) => ao[r.org])) / total
        const labMax = Math.max(...Object.values(Object.groupBy(group, (r) => r.org)).map(share))
        const bankMax = Math.max(...Object.values(Object.groupBy(group, (r) => r.bench)).map(share))
        near(Math.max(...Object.values(p.aOrg)), labMax)
        near(Math.max(...Object.values(p.aw)), bankMax)
        assert.equal(p.formal, labMax <= 0.25 && bankMax <= 0.1)
        near(
          p.cost,
          priced.reduce((v, r) => (v * r.usd) / (1 + Number(r.org.at(-1))), 1) ** (1 / priced.length),
        )
      }
      checkFront(points, 2)
    }
})

test('independent skyline retains identical points and rejects strict dominance', () => {
  const points = [
    [1, 0],
    [1, 2],
    [1, 2],
    [2, 2],
    [3, 4],
    [4, 5],
    [null, 99],
    [1, null],
  ].map(([cost, score], id) => ({ cost, score, id }))
  for (const b of [0.5, 1, 2, 3, 4]) checkFront(points, b)
})
