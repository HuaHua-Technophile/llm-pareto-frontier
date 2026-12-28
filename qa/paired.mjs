// Run with node qa/paired.mjs after building the standalone HTML.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const names = ['GPT', '全球']
const reference = 'GPT-6.2 Sol · medium'
const errors = []

// Verify the downloaded CSV independently of the application's serializer.
function compareCSV(text, result) {
  const [header, ...rows] = text
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split(/\r?\n/)
  const fields = (line) => {
    const cells = line.match(/"(?:[^"]|"")*"/g)
    assert.equal(cells.join(','), line)
    return cells.map((s) => s.slice(1, -1).replaceAll('""', '"'))
  }
  const keys = fields(header)
  if (result.length) assert.deepEqual(keys, Object.keys(result[0]))
  else
    for (const key of ['id', 'chart', 'cost', 'score', 'budget', 'inBudget', 'best'])
      assert.ok(keys.includes(key))
  assert.equal(rows.length, result.length)
  rows.forEach((line, i) => {
    const expected = keys.map((k) => {
      const v = result[i][k]
      if (v == null) return ''
      const cell = typeof v === 'string' ? v : JSON.stringify(v)
      return /^[=+@\-\t\r]/.test(cell) ? "'" + cell : cell
    })
    assert.deepEqual(fields(line), expected, result[i].chart + ' ' + result[i].id)
  })
}

// Use an all-pairs test rather than the sorted scan used in the app.
function audit(rows, budget) {
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length)
  const feasible = rows.filter((p) => p.cost <= budget)
  const top = Math.max(...feasible.map((p) => p.score))
  const cheapest = Math.min(...feasible.filter((p) => p.score === top).map((p) => p.cost))
  rows.forEach((p, i) => {
    assert.ok(p.cost > 0 && Number.isFinite(p.score))
    assert.equal(p.rank, i + 1)
    assert.equal(p.budget, budget)
    assert.equal(p.unit, 'ratio')
    if (i) assert.ok(rows[i - 1].score >= p.score)
    const dominated = rows.some(
      (q) => q.cost <= p.cost && q.score >= p.score && (q.cost < p.cost || q.score > p.score),
    )
    assert.equal(p.front, !dominated, p.id)
    assert.equal(p.inBudget, p.cost <= budget, p.id)
    assert.equal(p.best, p.score === top && p.cost === cheapest, p.id)
  })
}

// Reconstruct the displayed axis from its two extreme observations. This also
// catches stale projected positions when one panel changes size or filters.
function axis(values, pixels, direction) {
  if (!values.length) return
  assert.ok(pixels.every(Number.isFinite))
  const a = values.indexOf(Math.min(...values))
  const b = values.indexOf(Math.max(...values))
  if (a === b) return
  const scale = (pixels[b] - pixels[a]) / (values[b] - values[a])
  assert.ok(scale * direction > 0)
  values.forEach((value, i) => {
    const expected = pixels[a] + (value - values[a]) * scale
    assert.ok(Math.abs(expected - pixels[i]) < 1, 'Point outside one-pixel tolerance')
  })
}

try {
  const page = await browser.newPage({
    offline: true,
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    viewport: { width: 1920, height: 1080 },
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.goto(pathToFileURL('dist/llm-pareto-frontier.html').href)
  await page.locator('#plot0 svg').waitFor()
  const graph = (i) => page.locator('.graph[data-chart="' + i + '"]')
  const tab = (i) => page.locator('#tabs a').nth(i).click()
  const toggle = () => page.locator('#paired').click()
  const within = () => page.locator('.inline-opts label').filter({ hasText: '仅预算内' }).click()
  let previousDownload = 0
  async function download(name) {
    // Pace consecutive browser downloads independently of CPU and rendering speed.
    const pause = previousDownload + 350 - Date.now()
    if (pause > 0) await page.waitForTimeout(pause)
    // Exercise keyboard activation as well as pointer activation. Wait for layout after budget edits.
    const button = page.locator('#status').getByRole('button', { name, exact: true })
    await button.scrollIntoViewIfNeeded()
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      name === 'JSON' ? button.press('Enter') : button.click(),
    ])
    previousDownload = Date.now()
    assert.equal(file.suggestedFilename(), 'frontier.' + name.toLowerCase())
    return readFile(await file.path(), 'utf8')
  }
  async function effort(name) {
    await page.locator('#filters').click()
    const panel = page.locator('.filters-panel')
    await panel.getByRole('combobox', { name: '档位' }).click()
    await page.getByRole('option', { name, exact: true }).click()
    await panel.locator('.el-drawer__close-btn').click()
    await panel.waitFor({ state: 'hidden' })
  }
  async function budget(n) {
    const input = page.locator('.budget input')
    await input.fill(String(n))
    await input.press('Enter')
    await input.blur()
    assert.equal(Number(await input.inputValue()), n)
  }
  async function check(indices, budgets) {
    const { config, result, sourceCheck } = JSON.parse(await download('JSON'))
    assert.equal(sourceCheck.incomplete, false)
    assert.equal(
      sourceCheck.reports.reduce((n, r) => n + r.matched, 0),
      363,
    )
    compareCSV(await download('CSV'), result)
    assert.equal(config.paired, indices.length === 2)
    assert.ok(result.every((p) => indices.includes(names.indexOf(p.chart))))
    assert.equal(await page.locator('.graph').count(), indices.length)
    const groups = []
    for (const i of indices) {
      const rows = result.filter((r) => r.chart === names[i])
      groups[i] = rows
      assert.equal(config.cards[i].budget, budgets[i])
      audit(rows, budgets[i])
      if (rows.length) await graph(i).locator('.plot svg').waitFor()
      else {
        assert.equal(config.cards[i].within, true)
        assert.equal(budgets[i], 0)
        assert.equal(await graph(i).locator('.plot-stage').isVisible(), false)
      }
      const dots = await graph(i)
        .locator('[data-point]')
        .evaluateAll((els) =>
          els.map((el) => ({
            label: el.getAttribute('aria-label'),
            x: Number(el.dataset.x),
            y: Number(el.dataset.y),
          })),
        )
      assert.deepEqual(
        dots.map((d) => d.label),
        rows.map((p) => p.id + ' · ' + p.score.toFixed(2) + ' · ' + p.cost.toFixed(3) + '×'),
      )
      axis(
        rows.map((p) => Math.log(p.cost)),
        dots.map((d) => d.x),
        1,
      )
      axis(
        rows.map((p) => p.score),
        dots.map((d) => d.y),
        -1,
      )
      const stats = await graph(i).locator('.stats strong').allTextContents()
      const ids = (key) =>
        rows
          .filter((p) => p[key])
          .sort((a, b) => a.cost - b.cost)
          .map((p) => p.id)
          .join(' / ') || '—'
      assert.deepEqual(
        stats.map((s) => s.trim()),
        [ids('best'), ids('sweet'), rows[0]?.id ?? '—'],
      )
      if (i === config.tab) {
        assert.equal(await page.locator('.ranklist button').count(), rows.length)
        assert.equal(
          await page.locator('.ranklist .configuration b').count(),
          rows.filter((p) => p.front).length,
        )
      }
      console.log(names[i], config.cards[i].effort || '*', budgets[i], rows.length, ids('best'))
    }
    assert.deepEqual(errors, [])
    return groups
  }

  const [initial] = await check([0], [2])
  assert.ok(initial.every((p) => p.vendor === 'OpenAI'))
  await toggle()
  const [left, right] = await Promise.all([graph(0).boundingBox(), graph(1).boundingBox()])
  assert.ok(left.x + left.width <= right.x && Math.abs(left.y - right.y) < 2)
  assert.deepEqual((await check([0, 1], [2, 2]))[0], initial)

  // Include single-source records explicitly so that global candidates differ.
  await page.locator('.inline-opts label').filter({ hasText: '综合限多源' }).click()
  const [gpt, global] = await check([0, 1], [2, 2])
  assert.ok(global.some((p) => p.vendor !== 'OpenAI'))
  const points = (rows) => rows.map(({ id, score, cost }) => [id, score, cost])
  for (const level of ['low', 'medium']) {
    await effort(level)
    const [filtered, unchanged] = await check([0, 1], [2, 2])
    assert.deepEqual(points(filtered), points(gpt.filter((p) => p.effort === level)))
    assert.deepEqual(unchanged, global)
  }
  let medium
  for (const n of [0, 0.9, 1]) {
    await budget(n)
    const [filtered, unchanged] = await check([0, 1], [n, 2])
    assert.deepEqual(unchanged, global)
    const ref = filtered.find((p) => p.id === reference)
    assert.equal(ref.cost, 1)
    assert.equal(ref.inBudget, n === 1)
    assert.deepEqual(points(filtered), points(gpt.filter((p) => p.effort === 'medium')))
    medium = filtered
    await within()
    const [limited, other] = await check([0, 1], [n, 2])
    assert.deepEqual(points(limited), points(filtered.filter((p) => p.cost <= n)))
    assert.deepEqual(other, global)
    if (!n) {
      await toggle()
      assert.deepEqual((await check([0], [0]))[0], [])
      await toggle()
    }
    await within()
  }
  await tab(1)
  await effort('high')
  await budget(0.5)
  const [same, high] = await check([0, 1], [1, 0.5])
  assert.deepEqual(same, medium)
  assert.deepEqual(points(high), points(global.filter((p) => p.effort === 'high')))
  await page.reload()
  await page.locator('#plot1 svg').waitFor()
  assert.deepEqual(await check([0, 1], [1, 0.5]), [medium, high])
  await toggle()
  assert.deepEqual((await check([1], [1, 0.5]))[1], high)
  await tab(0)
  assert.deepEqual((await check([0], [1]))[0], medium)
  // A dollar-denominated board with missing receipts must not inherit a 1× reference.
  await toggle()
  await tab(1)
  await page.getByRole('combobox', { name: '任务基准' }).click()
  await page.getByRole('option', { name: 'Legal Research Bench v2', exact: true }).click()
  const mixed = JSON.parse(await download('JSON'))
  compareCSV(await download('CSV'), mixed.result)
  const legal = mixed.result.filter((p) => p.chart === '全球')
  assert.equal(legal.length, 3)
  assert.ok(
    legal.every(
      (p) =>
        p.unit === 'USD' &&
        p.cost === mixed.records.find((r) => r.id === p.id && r.bench === p.benchmark).usd,
    ),
  )
  assert.deepEqual(
    mixed.result.filter((p) => p.chart === 'GPT'),
    medium,
  )
  assert.equal(mixed.panels[1].unranked.filter((p) => p.cost == null).length, 5)
  await page.locator('.budget button.el-button').click()
  const unanchored = JSON.parse(await download('JSON'))
  assert.deepEqual(unanchored.result, medium)
  assert.ok(unanchored.panels[1].unranked.every((p) => p.cost == null))
  assert.deepEqual(errors, [])
  console.log('Offline chart, effort, budget, frontier and paired CSV/JSON checks passed.')
} finally {
  await browser.close()
}
