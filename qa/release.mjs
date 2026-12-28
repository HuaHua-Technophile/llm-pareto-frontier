// Run on either production root, a Pages subdirectory or the offline file.
import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initial, makeView } from '../src/state.js'
import { records } from '../catalog.js'
import { evaluate, analyze } from '../src/engine.js'
const root = process.argv[2] || pathToFileURL('dist/llm-pareto-frontier.html').href
const online = root.startsWith('http'),
  shots = mkdtempSync(join(tmpdir(), 'frontier-matrix-'))
const defaults = initial(records)
const expected = makeView(records, defaults, 0, evaluate, analyze).eligible.map((p) => p.id)
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const problems = []
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light', offline: !online })
  page
    .on('pageerror', (e) => problems.push(String(e)))
    .on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text().slice(0, 250))
    })
    .on('requestfailed', (r) => problems.push(r.url().slice(0, 160)))
    .on('response', (r) => {
      if (r.status() >= 400) problems.push([r.status(), r.url()])
    })
    .on('request', (r) => {
      if (!online && /^https?:/.test(r.url())) problems.push(r.url())
    })
  await page.addInitScript(() => {
    window.metrics = { cls: 0, lcp: 0 }
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        if (!e.hadRecentInput) window.metrics.cls += e.value
      }),
    ).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => (window.metrics.lcp = l.getEntries().at(-1).startTime)).observe({
      type: 'largest-contentful-paint',
      buffered: true,
    })
  })
  await page.goto(root, { timeout: 90000 })
  await page.waitForSelector('.plot svg')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  console.log(
    root,
    shots,
    await page.evaluate(() => ({
      ...window.metrics,
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      resources: performance.getEntriesByType('resource').length,
    })),
  )
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme })
    await page.waitForFunction((expected) => {
      const scheme = getComputedStyle(document.documentElement).colorScheme.split(' ')
      return scheme.includes('only') && scheme.includes(expected)
    }, colorScheme)
  }
  await page.locator('.ranklist button').first().click()
  // Ranking selection also opens the qualification detail. Close the detail so
  // the viewport matrix measures the standard chart layout with selection retained.
  await page.locator('#close-check').click()
  await page.locator('.gate-result').waitFor({ state: 'detached' })
  await page.locator('main.reader').evaluate((el) => (el.scrollTop = 0))
  const seen = []
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height })
    const ys = []
    for (const lang of ['zh-CN', 'en', 'es', 'pt', 'fr', 'ja', 'ru']) {
      await page.locator('.language-select').click()
      await page.locator(`.language-menu [data-language="${lang}"]:visible`).click()
      for (const theme of ['light', 'dark', 'oled']) {
        const group = page.locator('.hh-choice')
        const cycle = group.locator('.hh-cycle')
        if (await cycle.isVisible()) {
          for (let i = 0; i < 4 && (await group.getAttribute('data-choice')) !== theme; i++)
            await cycle.click()
        } else await group.locator('label').nth(['light', 'dark', 'oled'].indexOf(theme)).click()
        const snapshot = await page.evaluate(async () => {
          await document.fonts.ready
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const plot = document.querySelector('.plot'),
            box = plot.getBoundingClientRect()
          const ids = Array.from(document.querySelectorAll('button[data-point]'), (b) => b.dataset.point)
          const nav = document.querySelector('.tool-actions')
          return {
            ids,
            lang: document.documentElement.lang,
            theme: document.body.className,
            y: box.y + Number(plot.dataset.gridY),
            width: document.documentElement.scrollWidth,
            buttons: nav.scrollWidth - nav.clientWidth,
            selected: document.querySelector('button[data-point]')?.ariaPressed,
            canonical: document.querySelector('link[rel=canonical]')?.href,
          }
        })
        assert.equal(snapshot.lang, lang)
        assert.equal(snapshot.theme, theme)
        assert.equal(snapshot.width, width)
        assert.equal(snapshot.selected, 'true')
        assert.ok(
          snapshot.buttons <= 1,
          JSON.stringify({ lang, width, theme, overflow: snapshot.buttons }),
        )
        assert.ok(snapshot.y > 0 && snapshot.y < 400, JSON.stringify(snapshot))
        assert.deepEqual(snapshot.ids, expected)
        if (online)
          assert.equal(
            snapshot.canonical,
            'https://pareto.hua31.com/' + (lang === 'zh-CN' ? '' : lang + '/'),
          )
        if (theme === 'light') ys.push(Math.round(snapshot.y))
        if ((width === 390 && theme === 'dark') || (width === 1440 && lang === 'zh-CN'))
          await page.screenshot({ path: join(shots, [width, lang, theme].join('-') + '.png') })
        seen.push([width, lang, theme])
      }
    }
    console.log(width, ys.join('/'))
  }
  assert.equal(seen.length, 147)
  assert.deepEqual(problems, [])
  console.log('147 combinations passed')
} finally {
  await browser.close()
}
