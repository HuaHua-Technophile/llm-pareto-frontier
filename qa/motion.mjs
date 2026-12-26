import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const base = process.argv[2] || pathToFileURL('dist/llm-pareto-frontier.html').href
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(15000)
  await page.goto(base, { timeout: 60000 })
  await page.waitForSelector('.plot svg')
  async function checkPalette() {
    const trigger = page.locator('.art-trigger')
    await trigger.focus()
    await page.evaluate(() => {
      const animate = Element.prototype.animate
      window.paused = []
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args)
        if (this.matches('.art-popup,.art-marker')) {
          animation.pause()
          window.paused.push(animation)
        }
        return animation
      }
      window.restoreAnimate = () => { Element.prototype.animate = animate }
    })
    await trigger.press('Enter')
    await page.waitForFunction(() => window.paused.length === 1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => window.paused[0].playState === 'idle')
    assert.equal(await page.locator('.art-popup').evaluate((el) => getComputedStyle(el).opacity), '1')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await page.evaluate(() => {
      const observer = new MutationObserver(() => {})
      observer.observe(document.documentElement, { attributeFilter: ['data-artwork'] })
      document.querySelector('.art-gallery [aria-pressed=true]').click()
      const count = observer.takeRecords().length
      observer.disconnect()
      return count
    }), 0)
    await page.locator('.art-gallery [aria-pressed=false]').first().click()
    await page.waitForFunction(() => window.paused.length >= 2)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => window.paused.length >= 3)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => window.paused.every((a) => a.playState === 'idle'))
    await page.waitForSelector('.art-trigger:focus')
    await page.evaluate(() => window.restoreAnimate())
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  await checkPalette()
  const rank = page.locator('#rank')
  const summary = page.locator('#rank > summary')
  // Capture transitions at the point of creation, even on slow renderers.
  await page.evaluate(() => {
    window.motion = []
    document.addEventListener('transitionrun', (e) => {
      if (e.target.matches('.unfold') && e.propertyName === 'grid-template-rows')
        window.motion.push(e.target.closest('details').id)
    })
  })
  await summary.press('Enter')
  await rank.locator('table').waitFor()
  await page.waitForTimeout(400)
  const first = rank.locator('tbody tr:first-child button[aria-expanded]')
  await first.click()
  await rank.locator('tr.expanded dd').first().waitFor()
  await page.waitForTimeout(350)
  await first.click()
  await rank.locator('tr.expanded').waitFor({ state: 'detached' })
  await summary.press('Space')
  await rank.locator('table').waitFor({ state: 'detached' })
  assert.deepEqual(await page.evaluate(() => window.motion), ['rank', 'rank', 'rank', 'rank'])
  await summary.evaluate(async (el) => {
    for (let i = 0; i < 5; i++) {
      el.click()
      await new Promise((resolve) => setTimeout(resolve, 48))
    }
  })
  await page.waitForTimeout(400)
  assert.equal(await summary.getAttribute('aria-expanded'), 'true')
  assert.equal(await rank.locator('table').count(), 1)
  await summary.click()
  await rank.locator('table').waitFor({ state: 'detached' })
  const search = page.locator('#ranking input')
  const rows = page.locator('.ranklist button')
  const count = await rows.count()
  assert.ok(count > 0)
  await search.fill('no-such-model')
  await page.locator('.ranklist p').waitFor()
  await search.fill('')
  await page.waitForTimeout(400)
  assert.equal(await rows.count(), count)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => (window.motion.length = 0))
  await summary.click()
  await rank.locator('table').waitFor()
  await summary.click()
  await rank.locator('table').waitFor({ state: 'detached' })
  assert.deepEqual(await page.evaluate(() => window.motion), [])
  if (base.startsWith('http')) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(new URL('models/', base).href)
    await page.waitForSelector('.art-trigger')
    await checkPalette()
    await page.click('.directory-locale')
    await page.waitForSelector('.el-popper.directory-locales:visible')
    const item = page.locator('.directory-locales.el-popper li').first()
    assert.notEqual(await item.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    assert.equal(await page.locator('.directory-locales.el-popper li').count(), 7)
    assert(await page.locator('.directory-locales.el-popper').evaluate((el) => el.offsetWidth >= 150))
    await page.keyboard.press('Escape')
    await page.waitForSelector('.directory-locales', { state: 'hidden' })
    const tests = page.locator('details.tests').first()
    const height = await tests.evaluate((el) => el.offsetHeight)
    await tests.locator('summary').click()
    await page.waitForTimeout(360)
    assert.ok((await tests.evaluate((el) => el.offsetHeight)) > height)
    await tests.locator('summary').click()
    await page.waitForTimeout(360)
    assert.equal(await tests.evaluate((el) => el.offsetHeight), height)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.click('.directory-locale')
    await item.waitFor()
    for (const control of [item, page.locator('.directory-locale .el-select__wrapper')]) {
      assert.equal(await control.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    }
    await page.keyboard.press('Escape')
    await item.waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log('Disclosures, keyboard, interrupted transitions, ranking and reduced motion OK', base)
} finally {
  await browser.close()
}
