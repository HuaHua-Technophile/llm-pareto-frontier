import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const base = process.argv[2] || 'http://127.0.0.1:18595/'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(base)
  await page.locator('.plot svg').first().waitFor()
  let checks = 0
  const SIZES = [
    [320, 700],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [3840, 2160],
  ]
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height })
    for (const language of ['zh-CN', 'en', 'es', 'fr', 'ja', 'pt', 'ru']) {
      await page.locator('.language-select').click()
      await page.locator('.language-menu [data-language="' + language + '"]:visible').click()
      const bounds = await page.evaluate(() => {
        const groups = ['.desk > header > *', '.gate-bar > *', '.gate-heading > *']
        const rect = (node) => node.getBoundingClientRect()
        const overlaps = (a, b) =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
        return {
          header: rect(document.querySelector('.desk > header')).height,
          page: document.documentElement.scrollWidth,
          violations: groups.flatMap((selector) => {
            const nodes = [...document.querySelectorAll(selector)].filter((node) => rect(node).width)
            return nodes.flatMap((node, i) => {
              const r = rect(node)
              return r.left < -1 ||
                r.right > innerWidth + 1 ||
                node.scrollWidth > node.clientWidth + 2 ||
                nodes.slice(i + 1).some((sibling) => overlaps(r, rect(sibling)))
                ? [selector + ' ' + (node.id || node.className || node.tagName)]
                : []
            })
          }),
        }
      })
      const label = width + 'px ' + language
      assert.equal(bounds.page, width, label)
      assert.deepEqual(bounds.violations, [], label)
      if (width <= 760) assert.ok(bounds.header <= 72, label)
      if (process.env.PARETO_CAPTURE && [390, 1440].includes(width))
        await page.screenshot({
          path: join(tmpdir(), 'pareto-workspace-' + width + '-' + language + '.png'),
        })
      checks++
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.language-select').click()
  await page.locator('.language-menu [data-language="zh-CN"]:visible').click()
  const rank = page.locator('#ranking')
  const first = rank.locator('.ranklist button').first()
  await first.scrollIntoViewIfNeeded()
  const before = await rank.boundingBox()
  await first.click()
  const after = await rank.boundingBox()
  assert.ok(Math.abs(before.y - after.y) < 2, 'Ranking selection moved the chart or rank panel')
  assert.equal(await first.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#qualification .gate-result').count(), 1)
  await page.locator('#open-check').click()
  await page.locator('#close-check:focus').waitFor()
  await page.locator('#close-check').click()
  await page.locator('#open-check:focus').waitFor()
  assert.equal(await page.locator('#qualification .gate-result').count(), 0)
  assert.equal(await first.getAttribute('aria-pressed'), 'true')
  for (const [button, panel] of [
    ['#filters', '.filters-panel'],
    ['#weights-open', '.weights-panel'],
  ]) {
    await page.locator(button).click()
    const drawer = page.locator(panel)
    await drawer.waitFor()
    assert.equal(await drawer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true)
    if (process.env.PARETO_CAPTURE)
      await drawer.screenshot({ path: join(tmpdir(), 'pareto-workspace-' + panel.slice(1) + '.png') })
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
  }
  const touch = await browser.newPage({
    viewport: { width: 320, height: 700 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  touch.on('pageerror', (e) => errors.push(e.message))
  await touch.goto(base)
  await touch.locator('.plot svg').first().waitFor()
  for (const language of ['zh-CN', 'en', 'es', 'fr', 'ja', 'pt', 'ru']) {
    await touch.locator('.language-select').tap()
    await touch.locator('.language-menu [data-language="' + language + '"]:visible').tap()
    for (const [button, panel] of [
      ['#filters', '.filters-panel'],
      ['#weights-open', '.weights-panel'],
    ]) {
      await touch.locator(button).tap()
      const drawer = touch.locator(panel)
      await drawer.waitFor()
      if (panel === '.weights-panel') await drawer.locator('[aria-controls="weight-group-ao"]').tap()
      const layout = await drawer.evaluate((el) => ({
        overflow: el.scrollWidth > el.clientWidth + 1,
        clipped: [...el.querySelectorAll('.fields label, .el-checkbox, .weight, .row')]
          .filter(
            (node) =>
              !node.closest('[inert]') &&
              node.getBoundingClientRect().height &&
              node.scrollWidth > node.clientWidth + 2,
          )
          .map((node) => node.textContent),
        closeRight:
          el.getBoundingClientRect().right -
          el.querySelector('.el-drawer__close-btn').getBoundingClientRect().right,
      }))
      assert.equal(layout.overflow, false, language + panel)
      assert.deepEqual(layout.clipped, [], language + panel)
      assert.ok(layout.closeRight < 24, language + panel)
      await drawer.locator('.el-drawer__close-btn').tap()
      await drawer.waitFor({ state: 'hidden' })
    }
  }
  await touch.locator('.language-select').tap()
  await touch.locator('.language-menu [data-language="zh-CN"]:visible').tap()
  await touch.locator('#ranking .ranklist button').nth(0).tap()
  await touch.locator('#ranking .ranklist button').nth(1).tap()
  assert.equal(await touch.locator('#selection table tbody tr:not(.expanded)').count(), 2)
  await touch.locator('#rank > summary').tap()
  const table = touch.locator('#rank .scroll')
  await table.locator('table').waitFor()
  await table.locator('tbody tr:not(.expanded) button[aria-expanded]').first().tap()
  const detail = table.locator('.expanded .unfold')
  await detail.waitFor()
  const detailBefore = await detail.boundingBox()
  await table.evaluate((el) => (el.scrollLeft = 320))
  const detailAfter = await detail.boundingBox()
  assert.ok(Math.abs(detailBefore.x - detailAfter.x) <= 8)
  assert.equal(
    await table.evaluate((el) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      return ['thead th:first-child', 'tbody td:first-child'].every((selector) => {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = getComputedStyle(el.querySelector(selector)).backgroundColor
        ctx.fillRect(0, 0, 1, 1)
        return ctx.getImageData(0, 0, 1, 1).data[3] === 255
      })
    }),
    true,
  )
  await touch.locator('#open-sources').tap()
  await touch.locator('#review:focus').waitFor()
  await touch.locator('#review-query').fill('zz-no-result')
  assert.equal(await touch.locator('#review table tbody tr').count(), 0)
  await touch.locator('#review > button').first().tap()
  await touch.locator('#open-sources:focus').waitFor()
  await touch.close()
  assert.deepEqual(errors, [])
  console.log(
    checks,
    'viewport/language combinations, stable selection, keyboard focus, 14 touch drawers, sticky tables and source review passed',
  )
} finally {
  await browser.close()
}
