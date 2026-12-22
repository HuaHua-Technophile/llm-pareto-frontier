import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
const base = process.argv[2] || 'https://pareto.hua31.com/'
const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] })
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: 'reduce',
    colorScheme: 'dark',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.resourceType() === 'font') errors.push(r.url())
  })
  await page.goto(new URL('ru/models/', base).href)
  const nav = page.locator('.directory-links')
  await page.waitForSelector('.directory-links[data-overlayscrollbars]')
  for (const link of [nav.locator('a').last(), nav.locator('a').first()]) {
    await link.focus()
    assert(
      await link.evaluate((el) => {
        const n = el.parentElement.getBoundingClientRect(),
          r = el.getBoundingClientRect()
        return r.left >= n.left - 1 && r.right <= n.right + 1
      }),
    )
  }
  assert(await page.locator('header').evaluate((h) => h.offsetHeight < 80))
  await page.locator('.directory-locale').tap()
  const languages = page.locator('.el-popper.directory-locales:visible')
  await languages.waitFor()
  assert.equal(await languages.locator('li').count(), 7)
  await languages.locator('[lang=en]').click()
  await page.waitForURL(new URL('en/models/', base).href)
  await page.goto(new URL('ru/', base).href)
  await page.locator('.task .el-select__wrapper').tap()
  const checkBounds = async (selector) => {
    const popper = page.locator(selector)
    await popper.waitFor()
    await page.waitForTimeout(300)
    assert(
      await popper.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return (
          r.left >= -1 && r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth
        )
      }),
      selector,
    )
  }
  await checkBounds('.el-select__popper:visible')
  assert(
    await page
      .locator('.el-select__popper:visible li')
      .evaluateAll((items) => items.every((item) => item.scrollWidth <= item.clientWidth + 1)),
  )
  await page.keyboard.press('Escape')
  await page.locator('#filters').tap()
  await page.locator('.el-drawer .el-color-picker__trigger').first().click()
  await checkBounds('.el-popper.color-options:visible')
  await page.keyboard.press('Escape')
  await page.locator('.el-drawer__close-btn:visible').click()
  await page.locator('.filters-panel').waitFor({ state: 'hidden' })
  await page.locator('#weights-open').tap()
  const content = page.locator('.weights-panel .el-drawer__body')
  await content.waitFor()
  assert(await content.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  assert.deepEqual(errors, [])
  console.log('Directory keyboard, languages, benchmarks, color picker and weights fit at 320px')
} finally {
  await browser.close()
}
