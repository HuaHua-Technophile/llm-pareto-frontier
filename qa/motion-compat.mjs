import { firefox, webkit } from '@playwright/test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const base = process.argv[2] || 'http://127.0.0.1:18595/'
for (const [name, engine] of [
  ['Firefox', firefox],
  ['WebKit', webkit],
]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(base)
    await page.locator('.plot svg').first().waitFor()
    const rank = page.locator('#rank'),
      summary = rank.locator('summary').first()
    await summary.press('Enter')
    await rank.locator('table').waitFor()
    await summary.press('Space')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await rank.locator('table').waitFor({ state: 'detached' })
    for (const id of ['radar', 'heat', 'sens']) {
      const disclosure = page.locator('#' + id)
      await disclosure.locator(':scope > summary').click()
      await disclosure.locator('canvas').first().waitFor()
      await disclosure.locator(':scope > summary').click()
      await disclosure.locator('canvas').first().waitFor({ state: 'detached' })
    }
    await page.locator('#filters').click()
    const drawer = page.locator('.filters-panel')
    await drawer.waitFor()
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
    await page.locator('.art-trigger').click()
    const popup = page.locator('.art-popup')
    await popup.waitFor()
    await page.keyboard.press('Escape')
    await popup.waitFor({ state: 'hidden' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('.hh-cycle').waitFor()
    const dock = page.locator('.tool-actions')
    const bottom = () => dock.evaluate((e) => e.getBoundingClientRect().bottom)
    assert.ok(Math.abs((await bottom()) - 834) < 2)
    await page.locator('main.reader').evaluate((e) => (e.scrollTop = 500))
    assert.ok(Math.abs((await bottom()) - 834) < 2)
    for (let i = 0; i < 3; i++) {
      await page.locator('.hh-cycle').click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    }
    await page.goto(new URL('models/', base).href)
    const detail = page.locator('details.tests').first()
    const closed = await detail.evaluate((e) => e.offsetHeight)
    await detail.locator('summary').click()
    await page.waitForTimeout(300)
    assert.ok((await detail.evaluate((e) => e.offsetHeight)) > closed)
    await detail.locator('summary').click()
    await page.waitForTimeout(300)
    assert.equal(await detail.evaluate((e) => e.offsetHeight), closed)
    await page.goto(pathToFileURL('dist/llm-pareto-frontier.html').href)
    await page.locator('.plot svg').first().waitFor()
    await page.locator('#rank > summary').click()
    await page.locator('#rank table').waitFor()
    await page.locator('#rank > summary').click()
    await page.locator('#rank table').waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
    const fallback = await browser.newPage({
      viewport: { width: 390, height: 844 },
      javaScriptEnabled: false,
      colorScheme: 'dark',
    })
    await fallback.goto(base)
    const navigation = await fallback.locator('#platform-footer nav').boundingBox()
    assert.ok(navigation && navigation.y + navigation.height < 844)
    await fallback.close()
    console.log(
      name,
      'workbench, reduced-motion, overlays, fixed dock, themes, directory and offline disclosures passed',
    )
  } finally {
    await browser.close()
  }
}
