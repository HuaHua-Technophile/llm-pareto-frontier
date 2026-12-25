import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { records, excluded, reviews } from '../catalog.js'
import { aaRef } from '../src/aa.js'

// A new batch, even from a known host, needs a fresh check of who ran it.
const approved = {
  'Codex Radar': ['codexradar.com', 23],
  VulcanBench: ['vulcanbench.com', 26],
  LiveBench: ['livebench.ai', 203],
  'Bug Hunt Bench': ['bughunt.productcompass.pm', 34],
  'Berkeley RDI': ['agents-last-exam.org', 19],
  'Vals AI': ['www.vals.ai', 40],
  'AI BENCHY': ['aibenchy.com', 18],
}
for (const [org, [host, count]] of Object.entries(approved)) {
  const batch = records.filter((r) => r.org === org)
  assert.equal(batch.length, count, org)
  assert.ok(batch.every((r) => new URL(r.url).origin === 'https://' + host))
}
assert.equal(records.length, 363)
assert.equal(new Set(records.map((r) => r.bench)).size, 18)
assert.ok(excluded.every((r) => r.org === 'VulcanBench' && r.excluded))
assert.equal(excluded.length, 25)
const hash = createHash('sha256')
  .update(JSON.stringify([records, excluded, reviews, aaRef]))
  .digest('hex')
assert.equal(
  hash,
  'ee79a02ec0b41b2b64c69fa6f9b509eba36afd39d0e6295930ba0f3eefa5cc0a',
  'Recheck evaluator identity and audit data changes before release',
)
