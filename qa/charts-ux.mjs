import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const base = process.argv[2] || pathToFileURL('dist/llm-pareto-frontier.html').href
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const errors = []
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: width < 500,
      reducedMotion: 'reduce',
      offline: base.startsWith('file:'),
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(base)
    await page.locator('.plot svg').waitFor()
    const buttons = await page
      .locator('.plot-actions button')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
    assert.equal(buttons.length, 7)
    assert(buttons.every((r) => Math.abs(r.y - buttons[0].y) < 1 && r.width >= 24 && r.right <= width))
    if (width < 500) assert(buttons.every((r) => r.height >= 44))
    if (width !== 390) {
      await page.close()
      continue
    }

    await page.locator('.language-select').click()
    await page.locator('.language-menu [data-language="fr"]:visible').click()
    const legend = page.locator('.plot-legend')
    assert(await legend.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    assert(await legend.evaluate((el) => el.scrollHeight <= el.clientHeight + 1))
    for (const kind of ['png', 'svg']) {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator(`[data-action=${kind}]`).click(),
      ])
      const bytes = await readFile(await file.path())
      if (kind === 'svg') {
        assert.match(bytes.toString(), /GPT-6 Luna/)
        assert.match(bytes.toString(), /GPT-6\.3 Astra/)
      } else assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
    }

    await page.locator('#radar > summary').click()
    const radar = page.locator('#radar figure').first()
    await radar.locator('canvas').first().waitFor()
    assert.equal(await radar.locator('dt').count(), 6)
    assert.equal(await radar.locator('dd').count(), 6)
    assert(await radar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await page.locator('#radar > summary').click()

    await page.locator('#heat > summary').click()
    const heat = page.locator('#heat .matrix')
    const plot = heat.locator('[role=img]')
    await plot.locator('canvas').first().waitFor()
    const cols = heat.locator('.pager').last()
    assert(await heat.locator('.color-scale').isVisible())
    const sample = async () => {
      const columnPage = (await cols.locator('span').innerText()).match(/(\d+)–(\d+)/)
      assert(columnPage)
      const count = Number(columnPage[2]) - Number(columnPage[1]) + 1
      return plot.evaluate((el, count) => {
        const width = el.clientWidth
        const left = Math.min(112, Math.floor(width * 0.36))
        const x = left + (width - left - 12) / count / 2
        const y = 62 + 19
        const layers = [...el.querySelectorAll('canvas')].map((canvas) => {
          const ratio = canvas.width / canvas.clientWidth
          const n = Math.ceil(12 * ratio)
          const pixels = canvas
            .getContext('2d')
            .getImageData(Math.floor((x - 6) * ratio), Math.floor((y - 6) * ratio), n, n).data
          let covered = 0
          for (let i = 3; i < pixels.length; i += 4) covered += pixels[i] > 0 ? 1 : 0
          return covered / (n * n)
        })
        const rect = el.getBoundingClientRect()
        return { x: rect.x + x, y: rect.y + y, coverage: Math.max(...layers) }
      }, count)
    }
    await heat.evaluate((el) => el.scrollIntoView({ block: 'start' }))
    const present = await sample()
    assert(present.coverage > 0.75, 'The known first score cell must be filled')
    const initialSelection = await page.locator('.ranklist button[aria-pressed=true]').count()
    await page.mouse.click(present.x, present.y)
    assert.equal(await page.locator('.ranklist button[aria-pressed=true]').count(), initialSelection + 1)
    await cols.locator('button').last().click()
    await page.waitForTimeout(150)
    const missing = await sample()
    assert(
      missing.coverage > 0 && missing.coverage < 0.5,
      'The missing cell must show a dash without score fill',
    )
    await page.mouse.click(missing.x, missing.y)
    assert.equal(await page.locator('.ranklist button[aria-pressed=true]').count(), initialSelection + 1)
    await cols.locator('button').first().click()
    await page.waitForTimeout(150)
    assert((await sample()).coverage > 0.75, 'Returning to the previous columns restores scores')
    await page.locator('#heat > summary').click()

    await page.locator('#sens > summary').click()
    const sensitivity = page.locator('#sens .matrix')
    await sensitivity.locator('canvas').first().waitFor()
    assert(await sensitivity.locator('.color-scale.diverging').isVisible())
    const pages = sensitivity.locator('.pager')
    for (const pager of [pages.first(), pages.last()]) {
      const before = await pager.locator('span').innerText()
      await pager.locator('button').last().click()
      assert.notEqual(await pager.locator('span').innerText(), before)
      await pager.locator('button').first().click()
      assert.equal(await pager.locator('span').innerText(), before)
    }
    await page.locator('#sens > summary').click()
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'Chart controls, long legends, export, radar values, missing heat cells and sensitivity paging passed',
    base,
  )
} finally {
  await browser.close()
}
