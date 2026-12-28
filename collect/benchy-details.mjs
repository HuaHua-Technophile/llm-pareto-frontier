// Read the same public JSON feeds as the model page's value tooltips.
// Preserve displayed score and response time; never infer attempt counts from a rounded rate.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const dataset = JSON.parse(await readFile(new URL('../data/reason.json', import.meta.url)))
const home = dataset.find((r) => r.id === 'GPT-6.2 Sol · medium').url
const sources = []
async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw Error(url + ' ' + res.status)
  const data = await res.text()
  sources.push({ url, sha256: createHash('sha256').update(data).digest('hex') })
  return data
}
const page = await get(home)
const path = page.match(/data-site-data="([^"]+)"/)[1].replaceAll('&amp;', '&')
assert.ok(path.startsWith('/site-data.php?'))
const base = new URL(path, home).href + '&k='
const categories = [...new Set(Array.from(page.matchAll(/data-cat="([a-z0-9-]+)"/g), (m) => m[1]))]
assert.equal(categories.length, 11)
const tips = JSON.parse(await get(base + 'tips'))
const parts = {}
for (const name of categories) parts[name] = JSON.parse(await get(base + 'tips-cat-' + name)).rows
const obj = (fields, row) => Object.fromEntries(fields.map((x, i) => [x, row[i]]))
const models = tips.rows.map((row) => obj(tips.columns, row))
const result = dataset.map((r) => {
  const i = models.findIndex((x) => x.id === r.modelId + '::' + r.effort)
  assert.ok(i >= 0, r.id)
  const m = models[i]
  assert.equal(m.level, r.effort)
  assert.equal(m.total, r.n)
  assert.ok(
    Math.abs(m.passRate * 100 - r.score) < 0.011 &&
      Math.abs(m.cost / m.total - r.usd) < 1e-7 &&
      Math.abs(m.avgMs - r.minutes * 60000) < 1,
    r.id,
  )
  const breakdown = categories.map((name) => {
    const d = obj(tips.categoryColumns, parts[name][i])
    assert.ok(d.total > 0 && Number.isFinite(d.score) && Number.isFinite(d.totalMs))
    return {
      name,
      score: d.score,
      stability: d.stability,
      total: d.total,
      wrong: d.wrong,
      avgMs: d.avgMs,
      totalMs: d.totalMs,
    }
  })
  assert.equal(
    breakdown.reduce((s, x) => s + x.total, 0),
    m.total,
  )
  return {
    id: r.id,
    modelId: r.modelId,
    effort: r.effort,
    url: r.url,
    version: r.version,
    usdSuite: m.cost,
    avgMs: m.avgMs,
    totalMs: m.totalMs,
    input: m.inTokens,
    completion: m.completionTokens,
    reasoning: m.reasoningTokens,
    breakdown,
  }
})
await writeFile(
  process.argv[2],
  JSON.stringify({ collected: new Date().toISOString(), sources, rows: result }, null, 2) + '\n',
  { flag: 'wx' },
)
console.log(result.length, categories.length)
