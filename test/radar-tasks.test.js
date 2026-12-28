import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const detail = JSON.parse(readFileSync(new URL('../data/radar-tasks.json', import.meta.url)))
const core = JSON.parse(readFileSync(new URL('../data/core.json', import.meta.url))).filter(
  (r) => r.org === 'Codex Radar',
)
const fields = {
  combined: ['score', 100, 60],
  pompeii: ['score100', 100, 45],
  pelican: ['score', 100, 22.5],
  candy: ['correct', 1, 22.5],
}
const pinned = '2642b83d3e1cb96ea7cb9c38e485c899e25d0b4b45f0dbe8913d838f45b157dc'

test('Radar has exactly four public task measurements per reviewed GPT configuration', () => {
  assert.equal(detail.sha256, pinned)
  assert.equal(detail.round, 'codex-four-repeat-oauth-20261226')
  assert.equal(core.length, 23)
  assert.equal(detail.rows.length, 92)
  assert.equal(new Set(core.map((r) => r.id)).size, 23)
  for (const record of core) {
    for (const key of ['org', 'bench', 'url', 'version']) assert.equal(record[key], detail[key])
    assert.equal(record.date, detail.collected)
    assert.equal(record.tool, 'Codex Radar OAuth · ' + detail.round)
    const tasks = detail.rows.filter((t) => t.id === record.id)
    assert.equal(tasks.length, 4)
    assert.deepEqual(new Set(tasks.map((t) => t.task)), new Set(Object.keys(fields)))
    for (const t of tasks) {
      assert.equal(t.modelId, record.modelId)
      assert.equal(t.effort, record.effort)
      assert.deepEqual([t.field, t.max, t.weight], fields[t.task])
      assert.equal(typeof t.raw, t.task === 'candy' ? 'boolean' : 'number')
      assert.ok(t.raw >= 0 && t.raw <= t.max)
      assert.equal(t.costKind, 'api_equivalent_estimate')
      assert.ok(t.usd > 0 && t.seconds > 0)
      const elapsedMs = Date.parse(t.completedAt) - Date.parse(t.startedAt)
      assert.ok(Math.abs(elapsedMs - t.seconds * 1000) < 2)
      assert.ok(Date.parse(t.completedAt) <= Date.parse(detail.verifiedAt))
    }
  }
})

test('Radar weighted score and unweighted per-task USD and time reproduce the core snapshot', () => {
  for (const r of core) {
    const tasks = detail.rows.filter((t) => t.id === r.id)
    const sum = (f) => tasks.reduce((total, t) => total + f(t), 0)
    const raw = sum((t) => (Number(t.raw) / t.max) * t.weight)
    assert.equal(sum((t) => t.weight), 150)
    assert.ok(Math.abs(raw - r.raw) <= 5.001e-7, r.id)
    assert.ok(Math.abs((raw / 150) * 100 - r.score) <= 5.001e-7, r.id)
    assert.ok(Math.abs(sum((t) => t.usd) / 4 - r.usd) <= 5.001e-11, r.id)
    assert.ok(Math.abs(sum((t) => t.seconds) / 240 - r.minutes) <= 5.001e-7, r.id)
    assert.equal(r.estimated, true)
    for (const field of ['success', 'fullCost', 'subagentCost']) assert.equal(r[field], null)
  }
})

// Supplying the public JSON also catches swaps that leave aggregate scores or means unchanged.
if (process.env.RADAR_PUBLIC_JSON) {
  test('Radar task rows match the pinned publisher JSON at source precision', () => {
    const bytes = readFileSync(process.env.RADAR_PUBLIC_JSON)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), pinned)
    const original = JSON.parse(bytes)
    assert.equal(detail.verifiedAt, original.verified_at)
    assert.equal(detail.round, original.round_id)
    assert.equal(detail.version, original.protocol)
    assert.deepEqual(detail.judge, original.judge)
    assert.equal(detail.environment, original.version_boundary.environment_boundary)
    assert.equal(detail.pompeiiVersion, original.version_boundary.pompeii_prompt_version)
    assert.equal(detail.pricingSha256, original.pricing_projection_sha256)
    for (const row of detail.rows) {
      const matches = original.rows.filter((r) => r.model === row.modelId && r.effort === row.effort)
      assert.equal(matches.length, 1)
      const src = matches[0][row.task]
      assert.equal(row.selector, src.selector)
      assert.equal(row.raw, src[row.field])
      assert.equal(row.weight, original.task_weights[row.task])
      assert.equal(row.costKind, src.cost_kind)
      assert.equal(row.usd, src.cost_usd)
      assert.equal(row.seconds, src.model_elapsed_seconds)
      assert.equal(row.startedAt, src.model_started_at)
      assert.equal(row.completedAt, src.model_completed_at)
    }
  })
}
