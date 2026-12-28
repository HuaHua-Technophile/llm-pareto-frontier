// node collect/verify-live.mjs > "$env:TEMP/pareto-check.json" (PowerShell, Node 22+)
// Public GETs only. No raw responses, candidate records or writes to the snapshot.
// An incomplete fetch/parse returns 1; --strict also returns 2 for review findings.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const read = (name) => readFileSync(new URL('../data/' + name, import.meta.url))
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const pins = (name) =>
  read(name + '.md')
    .toString()
    .match(/^[a-f0-9]{64}\r?$/gm)
    ?.map((s) => s.trim()) ?? []
const [radarPin, vbPin] = pins('core')
const files = ['core', 'global', 'ale', 'bughunt', 'reason', 'vals']
const snapshot = files.map((name) => {
  const bytes = read(name + '.json')
  return { file: 'data/' + name + '.json', sha256: digest(bytes), rows: JSON.parse(bytes) }
})
const rows = snapshot.flatMap((x) => x.rows)
const unique = (xs) => [...new Set(xs)]
const one = (matches) => {
  if (matches.length !== 1) throw Error('Expected one matching record, found ' + matches.length)
  return matches[0]
}
function num(value) {
  if (
    value == null ||
    typeof value === 'boolean' ||
    String(value).trim() === '' ||
    !Number.isFinite(+value)
  )
    throw Error('Missing or invalid numeric observation')
  return +value
}
const mean = (xs) => xs.reduce((a, b) => a + num(b), 0) / num(xs.length)
const round = (x, digits) => +num(x).toFixed(digits)

// Includes quoted commas, escaped quotes and multiline notes in the run receipts.
function csv(body) {
  const records = []
  let row = [],
    field = '',
    quoted = false
  for (let i = 0; i <= body.length; i++) {
    const c = body[i] ?? '\n'
    if (c === '"') {
      if (quoted && body[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && (c === ',' || c === '\n')) {
      row.push(field)
      field = ''
      if (c === '\n') {
        if (row.length > 1 || row[0]) records.push(row)
        row = []
      }
    } else if (c !== '\r') field += c
  }
  const header = records.shift()
  if (quoted || !header || unique(header).length !== header.length)
    throw Error('Invalid CSV header or quotation')
  return records.map((values) => {
    if (values.length !== header.length) throw Error('Changed CSV column count')
    return Object.fromEntries(header.map((key, i) => [key, values[i]]))
  })
}

async function audit(org, prepare) {
  const batch = rows.filter((r) => r.org === org)
  const report = {
    org,
    rows: batch.length,
    snapshotVersions: unique(batch.map((r) => r.version)),
    inputs: [],
    missingInSnapshot: Object.fromEntries(
      ['usd', 'minutes', 'success', 'repeats', 'fullCost', 'subagentCost'].map((k) => [
        k,
        batch.filter((r) => r[k] == null).length,
      ]),
    ),
    fields: {},
    matched: 0,
    conflicts: [],
    unavailable: [],
    differentBatch: [],
    notes: [],
  }
  async function load(url, pinned) {
    const input = { url }
    report.inputs.push(input)
    for (let i = 0; i < 2; i++) {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(org === 'Vals AI' ? 90000 : 30000),
        })
        input.http = response.status
        input.attempts = i + 1
        if (response.redirected) input.resolvedUrl = response.url
        if (!response.ok) throw Error('HTTP ' + response.status)
        const bytes = new Uint8Array(await response.arrayBuffer())
        input.sha256 = digest(bytes)
        if (pinned) {
          input.snapshotSha256 = pinned
          input.changed = input.sha256 !== pinned
        }
        return new TextDecoder().decode(bytes)
      } catch (err) {
        if (i === 1) {
          input.error = err.message
          throw err
        }
        await delay(700)
      }
    }
  }
  let lookup
  try {
    lookup = await prepare(load, report, batch)
  } catch (err) {
    report.error = err.message
    return report
  }
  for (const row of batch) {
    const key = { id: row.id, bench: row.bench }
    try {
      const { values, reason, reference, roundedPercentage } = await lookup(row)
      if (reason) {
        report.differentBatch.push({ ...key, reason, ...(reference ? { reference } : {}) })
        continue
      }
      const diff = {}
      if (!values || !Object.keys(values).length) throw Error('No comparable fields')
      for (const [field, live] of Object.entries(values)) {
        if (live === undefined || (typeof live === 'number' && !Number.isFinite(live)))
          throw Error('Invalid ' + field)
        const old = row[field]
        report.fields[field] = (report.fields[field] || 0) + 1
        if (
          old === live ||
          (typeof old === 'number' && typeof live === 'number' && Math.abs(old - live) < 1e-8)
        )
          continue
        diff[field] = { snapshot: old ?? null, live }
      }
      if (roundedPercentage != null) {
        report.fields.roundedPercentage = (report.fields.roundedPercentage || 0) + 1
        if (round(row.score, 1) !== roundedPercentage)
          diff.roundedPercentage = { snapshot: round(row.score, 1), live: roundedPercentage }
      }
      if (Object.keys(diff).length) report.conflicts.push({ ...key, diff })
      else report.matched++
    } catch (err) {
      report.unavailable.push({ ...key, reason: err.message })
    }
  }
  return report
}

async function livebench(load, report) {
  const release = '20261106'
  report.release = release
  report.notes.push('CSV only. Model keys are checked, UI effort labels are not independently verified.')
  const [scores, costs, times] = await Promise.all(
    ['table', 'cost', 'llm_time'].map(async (file) =>
      csv(await load('https://livebench.ai/data/' + release + '/' + file + '.csv')),
    ),
  )
  return (r) => {
    const [s, c, t] = [scores, costs, times].map((table) =>
      one(table.filter((x) => x.model === r.modelId)),
    )
    const f = r.sourceKey,
      n = num(c['nq_' + f])
    const totalUsd = c[f] ? num(c[f]) : null
    return {
      values: {
        version: '2.0 / ' + release,
        score: num(s[f]),
        n,
        totalUsd,
        usd: totalUsd && n ? totalUsd / n : null,
        minutes: t[f] && num(t['n_' + f]) === n ? num(t[f]) / 60 : null,
      },
    }
  }
}

async function ale(load, report) {
  const data = JSON.parse(await load('https://agents-last-exam.org/api/demo/leaderboard/v1.1'))
  report.resultsUpdatedAt = data.resultsUpdatedAt
  report.resultsChanged = !String(data.resultsUpdatedAt).startsWith('2026-11-18')
  report.rates = data.costRatesAsOf
  report.commit = data.benchmarkReference.commit
  report.notes.push(
    'Snapshot results updated 2026-11-18. Feed changes require separate external-run review.',
  )
  return (r) => {
    const x = one(
      data.rows.filter(
        (t) =>
          t.split === 'v1.1' &&
          t.model === r.modelId &&
          t.harness === r.tool &&
          t.harnessVariant.replace(/^reasoning-/, '') === r.effort,
      ),
    )
    if (report.rates !== '2026-11-17' || x.runs !== x.tasks || x.splitTasks !== x.tasks)
      return { reason: 'Changed rate schedule or sample' }
    return {
      values: {
        version: 'v1.1 · ' + report.commit.slice(0, 7),
        n: x.tasks,
        score: num(x.avgScore) * 100,
        success: x.passes,
        totalUsd: x.totalCostUsd,
        usd: num(x.totalCostUsd) / num(x.tasks),
        minutes: num(x.totalDurationS) / x.tasks / 60,
      },
    }
  }
}

async function vulcan(load) {
  const board = csv(await load('https://vulcanbench.com/assets/data/swe-v4-board.csv', vbPin))
  return (r) => {
    const x = one(
      board.filter(
        (t) =>
          t.model === r.model.replace(/^Claude /, '') &&
          t.lab === r.vendor &&
          (t.lab === 'OpenAI' && t.effort === 'extra-high' ? 'xhigh' : t.effort) === r.effort,
      ),
    )
    return {
      values: {
        version: x.protocol,
        tool: x.harness,
        score: round(x.code_quality, 2),
        n: num(x.passed_of),
        judged: num(x.n),
        success: num(x.passed),
        usd: x.mean_usd ? num(x.mean_usd) : null,
        minutes: round(x.mean_minutes, 3),
      },
    }
  }
}

async function radar(load, report, batch) {
  const data = JSON.parse(
    await load('https://codexradar.com/data/codex-four-task-results.json', radarPin),
  )
  report.round = data.round_id
  report.snapshotRounds = unique(batch.map((r) => r.tool.split(' · ').at(-1)))
  report.protocol = data.protocol
  report.notes.push(
    'Different rounds never count as confirmations. API equivalents exclude unreported expenses. Child charges and full bills unknown.',
  )
  const weights = { combined: 60, pompeii: 45, pelican: 22.5, candy: 22.5 }
  if (
    Object.keys(data.task_weights).length !== 4 ||
    Object.entries(weights).some(([k, v]) => data.task_weights[k] !== v)
  )
    throw Error('Changed task weights')
  return (r) => {
    if (r.version !== data.protocol) return { reason: 'Protocol changed' }
    const x = one(data.rows.filter((t) => t.model === r.modelId && t.effort === r.effort))
    const tasks = Object.keys(weights).map((k) => x[k])
    const raw =
      num(x.combined.score) * 0.6 +
      num(x.pompeii.score100) * 0.45 +
      num(x.pelican.score) * 0.225 +
      (typeof x.candy.correct === 'boolean' ? +x.candy.correct : num(x.candy.correct)) * 22.5
    const values = {
      raw: round(raw, 6),
      score: round(raw / 1.5, 6),
      n: tasks.length,
      usd: round(mean(tasks.map((t) => t.cost_usd)), 10),
      minutes: round(mean(tasks.map((t) => t.model_elapsed_seconds)) / 60, 6),
    }
    if (r.tool.split(' · ').at(-1) !== data.round_id)
      return {
        reason: 'Round changed',
        reference: { snapshot: { raw: r.raw, usd: r.usd, minutes: r.minutes }, live: values },
      }
    return { values }
  }
}

async function bughunt(load, report) {
  const [boardPin, runsPin] = pins('bughunt')
  const base = 'https://bughunt.productcompass.pm/'
  const board = JSON.parse(await load(base + 'data/benchmark.json', boardPin))
  const receipts = csv(await load(base + 'results/runs.csv', runsPin))
  report.notes.push(
    '105 defects per run. Recompute means from receipts, use published correction when all run costs are missing.',
  )
  return (r) => {
    const matching = board.runs.filter(
      (t) =>
        t.model_id === r.modelId &&
        t.effort === r.effort &&
        t.harness + ' · ' + t.harness_version === r.tool &&
        '105 / ' + t.date === r.version,
    )
    if (matching.length && matching.every((x) => x.superseded)) return { reason: 'Superseded run' }
    const x = one(matching.filter((t) => !t.superseded))
    const runs = receipts.filter((t) => t.board_row === x.id && t.row_status === 'live')
    if (
      !runs.length ||
      runs.length !== x.n_runs ||
      runs.some((t) => t.effort !== r.effort || t.model !== x.model || t.cost_kind !== x.cost_kind)
    )
      throw Error('Receipt coverage or run identity changed')
    const raw = mean(runs.map((t) => t.fixed_of_105))
    const costs = runs.map((t) => t.cost_usd).filter(Boolean)
    if (costs.length && costs.length !== runs.length) throw Error('Incomplete receipt costs')
    const usd = costs.length ? mean(costs) : num(x.cost_usd)
    if (Math.abs(raw - num(x.fixed)) > 0.051 || Math.abs(usd - num(x.cost_usd)) > 0.011)
      throw Error('Receipts disagree with publisher means')
    return {
      values: {
        raw,
        score: (100 * raw) / 105,
        repeats: runs.length,
        costKind: x.cost_kind,
        usd,
        minutes: mean(runs.map((t) => t.wall_min)),
      },
    }
  }
}

function unpack(value) {
  if (Array.isArray(value) && value.length === 2 && Number.isInteger(value[0]))
    return value[0] === 1 ? value[1].map(unpack) : unpack(value[1])
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unpack(v)]))
  return value
}

async function vals(load, report) {
  const views = new Map()
  const expected = {
    programbench: 200,
    'fabv2-1': 449,
    'emb-v1-1': 102,
    legal_research: 208,
    tax_agent_bench: 193,
    'code-migration-v1-1': 130,
  }
  report.versions = {}
  async function chart(url) {
    const slug = url.split('/').at(-1)
    if (!Object.hasOwn(expected, slug) || url !== 'https://www.vals.ai/benchmarks/' + slug)
      throw Error('Unexpected Vals page')
    const body = await load(url)
    if (slug === 'programbench') {
      const path = body.match(/href="(\/_astro\/benchmark_view_programbench\.[\w-]+\.json)"/)?.[1]
      if (!path) throw Error('ProgramBench chart link missing')
      return JSON.parse(await load('https://www.vals.ai' + path))
    }
    for (const [, props] of body.matchAll(/<astro-island\b[^>]*?\bprops="([^"]*)"/g)) {
      if (!props.includes('reasoning_effort')) continue
      const data = JSON.parse(
        props.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&'),
      )
      const view = unpack(data.benchmarkView)
      if (view?.tasks?.overall) return view
    }
    throw Error('Overall chart missing')
  }
  return async (r) => {
    if (!views.has(r.url)) views.set(r.url, chart(r.url))
    const view = await views.get(r.url)
    const meta = view.metadata
    if (meta.benchmark !== r.bench || meta.slug !== r.url.split('/').at(-1))
      throw Error('Suite identity changed')
    const version = meta.updated + ' / ' + meta.version
    report.versions[r.bench] = { snapshot: r.version, live: version }
    if (r.version.split(' / ')[1] !== String(meta.version)) return { reason: 'Suite version changed' }
    const x = view.tasks.overall[r.modelId]
    if (!x) throw Error('Endpoint missing')
    if ((x.reasoning_effort || x.compute_effort || '未标注') !== r.effort || x.provider !== r.provider)
      return { reason: 'Changed effort or provider' }
    const measured = num(x.token_tasks_measured)
    const complete = measured === expected[meta.slug]
    return {
      values: {
        measured,
        expected: expected[meta.slug],
        score: round(x.accuracy, 2),
        se: round(x.stderr, 3),
        usd: complete ? round(x.cost_per_test, 4) : null,
        minutes: complete ? round(num(x.latency) / 60, 2) : null,
      },
    }
  }
}

// The public model pages now expose a rounded pass percentage, not the old
// per-category attempt counts. Never infer a new count from the percentage.
async function benchy(load, report) {
  report.notes.push(
    'Partial check only. n, cost and latency from the public page. Compare the displayed attempt percentage to 0.1 pp. Original category counts and exact scores remain unverified.',
  )
  return async (r) => {
    if (!/^https:\/\/aibenchy\.com\/model\/openai-gpt-[\w-]+\/$/.test(r.url))
      throw Error('Unexpected model URL')
    const body = await load(r.url)
    const block = body.match(/id="compare-charts-data" type="application\/json">([^<]+)/)?.[1]
    if (!block) throw Error('No public chart data')
    const data = JSON.parse(block)
    if (data.highlight_model_id !== r.modelId + '::' + r.effort)
      throw Error('Different highlighted configuration')
    const x = one(data.models.filter((t) => t.model_id === data.highlight_model_id))
    const text = body
      .replace(/<style[^>]*>[\s\S]*?<\/style>|<script[^>]*>[\s\S]*?<\/script>|<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
    const n = num(text.match(/Tests Correct \d+\/(\d+)/)?.[1])
    const pct = num(text.match(/Attempt pass rate ([\d.]+)%/)?.[1])
    return {
      values: {
        n,
        usd: round(num(x.total_cost_usd) / n, 8),
        minutes: round(num(x.avg_answer_latency_ms) / 60000, 6),
      },
      roundedPercentage: pct,
    }
  }
}

const checks = {
  LiveBench: livebench,
  'Berkeley RDI': ale,
  VulcanBench: vulcan,
  'Codex Radar': radar,
  'Bug Hunt Bench': bughunt,
  'Vals AI': vals,
  'AI BENCHY': benchy,
}
const startedAt = new Date().toISOString()
const reports = await Promise.all(Object.entries(checks).map(([org, prepare]) => audit(org, prepare)))
const unchecked = unique(rows.map((r) => r.org)).filter((org) => !Object.hasOwn(checks, org))
const incomplete =
  unchecked.length > 0 || reports.some((s) => s.error || s.unavailable.length || !s.rows)
const review = reports.some(
  (s) =>
    s.differentBatch.length ||
    s.resultsChanged ||
    s.conflicts.length ||
    s.inputs.some((i) => i.changed) ||
    Object.values(s.versions || {}).some((v) => v.snapshot !== v.live),
)
console.log(
  JSON.stringify(
    {
      startedAt,
      checkedAt: new Date().toISOString(),
      snapshotDates: unique(rows.map((r) => r.date)),
      snapshot: snapshot.map(({ file, sha256, rows }) => ({ file, sha256, count: rows.length })),
      scope:
        'Selected fields of scoring inputs only. A match does not verify evaluator identity, licensing, billing completeness, added configurations or excluded records.',
      incomplete,
      reviewRequired: review || incomplete,
      unchecked,
      reports,
    },
    null,
    2,
  ),
)
if (incomplete) process.exitCode = 1
else if (review && process.argv.includes('--strict')) process.exitCode = 2
