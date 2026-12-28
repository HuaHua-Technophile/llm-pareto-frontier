import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const errors = []
try {
  for (const [width, height, mode] of [
    [1440, 900, 'dark'],
    [1024, 768, 'light'],
    [390, 844, 'oled'],
    [3840, 2160, 'oled'],
    [320, 700, 'dark'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      offline: true,
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    await page.goto(pathToFileURL('dist/llm-pareto-frontier.html').href)
    await page.locator('#plot0 svg').waitFor()
    if (width > 760)
      await page.locator('.hh-choice label').nth(['light', 'dark', 'oled'].indexOf(mode)).click()
    else
      for (
        let i = 0;
        i < 3 && (await page.locator('.hh-choice').getAttribute('data-choice')) !== mode;
        i++
      )
        await page.locator('.hh-cycle').click()
    await page.locator('#paired').click()
    await page.locator('#plot1 svg').waitFor()
    await page.waitForTimeout(400)
    const result = await page.evaluate(() => ({
      overflow: document.body.scrollWidth - innerWidth,
      theme: document.body.className,
      panels: [...document.querySelectorAll('.plot')].map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        const labels = el.getLabels()
        return {
          x,
          y,
          width,
          height,
          count: labels.length,
          clash: labels.some((a, i) =>
            labels
              .slice(i + 1)
              .some((b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom),
          ),
        }
      }),
    }))
    console.log(width, JSON.stringify(result))
    if (process.env.PARETO_CAPTURE)
      await page.screenshot({ path: join(tmpdir(), 'pareto-paired-' + width + '.png') })
    const [a, b] = result.panels
    assert.equal(result.theme, mode)
    assert.ok(result.overflow <= 0)
    assert.ok(result.panels.every((p) => p.count && !p.clash))
    if (width > 1000) assert.ok(Math.abs(a.y - b.y) < 1 && a.x + a.width <= b.x)
    else assert.ok(a.y + a.height <= b.y)
    await page.locator('#filters').click()
    await page.locator('.filters-panel').getByRole('combobox', { name: '档位' }).click()
    await page.keyboard.press('Escape')
    await page.locator('.filters-panel .el-drawer__close-btn').click()
    await page.locator('.filters-panel').waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
