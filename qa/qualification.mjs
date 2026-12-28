import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const base = process.env.PARETO_DIR || process.cwd()
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 960 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(7000)
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL(join(base, 'dist/llm-pareto-frontier.html')).href)
  const panel = page.locator('#qualification')
  const card = panel.locator('.gate-result')
  const budget = page.locator('.budget input')
  const sol = 'GPT-6.2 Sol · medium'
  const json = async () => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#status').getByRole('button', { name: 'JSON', exact: true }).click(),
    ])
    return JSON.parse(await readFile(await file.path(), 'utf8'))
  }
  await page.locator('#plot0 svg').waitFor()
  await page.locator('.ranklist button').filter({ hasText: sol }).click()
  assert.equal(await card.getAttribute('data-id'), sol)
  const expected = JSON.parse(
    await readFile(join(base, 'docs/qualification.json'), 'utf8'),
  ).inspections.find((x) => x.id === sol)
  assert.equal(await panel.locator('[data-gate]').count(), expected.checks.length)
  for (const check of expected.checks) {
    const cell = panel.locator('[data-gate="' + check.key + '"]')
    assert.equal(await cell.getAttribute('data-pass'), String(check.pass))
    assert.ok((await cell.innerText()).includes(check.value), check.key)
    if (!check.pass) assert.ok((await cell.innerText()).includes(check.need))
  }
  if (process.env.PARETO_CAPTURE)
    await page.screenshot({ path: join(tmpdir(), 'pareto-qualification.png') })
  await panel.locator('#gate-runs summary').click()
  assert.equal(await panel.locator('.task-table tbody tr').count(), 41)
  assert.equal(await panel.locator('.task-table a[href^="https://"]').count(), 41)
  await panel.locator('#gate-related summary').click()
  assert.equal(await panel.locator('.related-table tbody tr').count(), 15)
  const data = await json()
  assert.deepEqual(
    data.panels[0].qualification.find((x) => x.id === sol),
    expected,
  )
  assert.equal(data.drilldown.radar.rows.length, 92)
  assert.equal(data.drilldown.coding.rows.length, 411)
  await page.locator('#paired').click()
  await page.locator('#plot1 svg').waitFor()
  await page.locator('[data-chart="1"] [data-point="GPT-6.3 Astra · max"]').press('Enter')
  assert.equal(await card.getAttribute('data-id'), 'GPT-6.3 Astra · max')
  assert.equal(await page.locator('#tabs a').nth(1).getAttribute('aria-current'), 'page')
  await panel.locator('#gate-related summary').click()
  assert.match(
    await panel.locator('.related-table').innerText(),
    /Mathematical Sciences · 88.235% · n=17/,
  )
  await page.locator('#filters').click()
  await page.locator('.filters-panel label').filter({ hasText: '仅预算内' }).click()
  await page.locator('.filters-panel .el-drawer__close-btn').click()
  await budget.fill('0')
  await budget.press('Enter')
  await budget.blur()
  assert.equal(await card.count(), 0)
  const empty = await json()
  assert.equal(empty.panels[1].qualification.length, 0)
  assert.equal(empty.panels[0].qualification.length, 28)
  assert.ok(empty.result.every((r) => r.chart === 'GPT'))
  await page.locator('#filters').click()
  await page.locator('.filters-panel label').filter({ hasText: '仅预算内' }).click()
  await page.locator('.filters-panel .el-drawer__close-btn').click()
  await page.getByRole('combobox', { name: '任务基准' }).click()
  await page.getByRole('option', { name: 'Legal Research Bench v2', exact: true }).click()
  await panel.locator('.el-checkbox').click()
  await page.reload()
  await page.locator('#plot1 svg').waitFor()
  const legal = await json()
  assert.equal(legal.config.cards[1].missingOnly, true)
  assert.equal(legal.panels[1].qualification.length, 8)
  assert.equal(legal.panels[1].unranked.length, 5)
  assert.ok(legal.panels[1].unranked.every((x) => x.cost === null))
  await panel.getByRole('combobox').click()
  await page.getByRole('option').filter({ hasText: 'N/A' }).first().click()
  assert.match(await card.innerText(), /N\/A/)
  assert.match(await card.locator('.gate-line').innerText(), /未知/)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.locator('#status').getByRole('button', { name: 'AA 对照' }).click()
  await page.locator('#open-check').click()
  assert.equal(await panel.locator('[data-gate=observed]').getAttribute('data-pass'), 'false')
  assert.equal(await panel.locator('[data-gate=validation]').getAttribute('data-pass'), 'false')
  assert.equal(await panel.locator('[data-gate=ability]').getAttribute('data-pass'), 'null')
  await page.locator('#filters').click()
  await page.locator('.filters-panel label').filter({ hasText: '含折算费用' }).click()
  await page.locator('.filters-panel .el-drawer__close-btn').click()
  assert.equal(await panel.locator('[data-gate=observed]').getAttribute('data-pass'), 'null')
  assert.equal(await panel.locator('[data-gate=validation]').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS: budget, empty set, unpriced evidence, paired point selection, gate report, 41 task rows, 15 external checks, math subscore and export',
  )
} finally {
  await browser.close()
}
