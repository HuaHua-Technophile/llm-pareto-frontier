import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const base = process.argv[2] || pathToFileURL('dist/llm-pareto-frontier.html').href
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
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
      window.restoreAnimate = () => {
        Element.prototype.animate = animate
      }
    })
    await trigger.press('Enter')
    await page.waitForFunction(() => window.paused.length === 1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => window.paused[0].playState === 'idle')
    assert.equal(await page.locator('.art-popup').evaluate((el) => getComputedStyle(el).opacity), '1')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(
      await page.evaluate(() => {
        const observer = new MutationObserver(() => {})
        observer.observe(document.documentElement, { attributeFilter: ['data-artwork'] })
        document.querySelector('.art-gallery [aria-pressed=true]').click()
        const count = observer.takeRecords().length
        observer.disconnect()
        return count
      }),
      0,
    )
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
  const coordinates = (target) =>
    target
      .locator('button[data-point]')
      .evaluateAll((points) => points.map((p) => [p.dataset.x, p.dataset.y]))
  const initial = await coordinates(page)
  assert.ok(initial.length > 0)
  await page.locator('[data-action=zoom-in]').click()
  const zoomed = await coordinates(page)
  assert.notDeepEqual(zoomed, initial)
  await page.locator('article').evaluate((el) => el.classList.add('qa-motion-probe'))
  await page.waitForTimeout(250)
  assert.deepEqual(await coordinates(page), zoomed)
  await page.locator('article').evaluate((el) => el.classList.remove('qa-motion-probe'))
  await page.locator('[data-action=reset]').click()
  assert.deepEqual(await coordinates(page), initial)
  await page.locator('[data-action=full]').click()
  await page.waitForFunction(
    () => document.querySelector('.frontier-chart.full')?.offsetWidth >= innerWidth - 2,
  )
  await page.locator('[data-action=full]').click()
  await page.locator('.frontier-chart.full').waitFor({ state: 'hidden' })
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
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('#open-check').click()
  await page.locator('.gate-result').waitFor()
  await page.locator('#close-check:focus').waitFor()
  await page.locator('#gate-runs summary').click()
  await page.locator('#gate-runs table').first().waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#gate-runs summary').click()
  await page.locator('#gate-runs table').first().waitFor({ state: 'detached' })
  await page.locator('#close-check').click()
  await page.locator('.gate-result').waitFor({ state: 'detached' })
  await page.locator('#open-check:focus').waitFor()
  await page.locator('#open-sources').press('Enter')
  await page.locator('#review:focus').waitFor()
  await page.locator('#review > button').first().click()
  await page.locator('#review').waitFor({ state: 'detached' })
  await page.locator('#open-sources:focus').waitFor()
  await page.locator('#heat > summary').click()
  const heatmap = page.locator('#heat .matrix')
  await heatmap.locator('canvas').first().waitFor()
  const columns = heatmap.locator('.pager').last()
  await columns.getByRole('button', { name: '→' }).click()
  const beforeResize = await columns.locator('span').innerText()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  const [start, end] = (await columns.locator('span').innerText()).match(/\d+/g).map(Number)
  const previousStart = Number(beforeResize.match(/\d+/)[0])
  assert.ok(start <= previousStart && previousStart <= end)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(250)
  assert.equal(await columns.locator('span').innerText(), beforeResize)
  await page.locator('#heat > summary').click()
  await heatmap.waitFor({ state: 'detached' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const [button, panel] of [
    ['#filters', '.filters-panel'],
    ['#weights-open', '.weights-panel'],
    ['#share', '.share-panel'],
    ...(base.startsWith('http') ? [['.feedback-link', '.feedback-dialog']] : []),
  ]) {
    await page.locator(button).click()
    const dialog = page.locator(panel)
    await dialog.waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await page.waitForFunction(() => !document.querySelector('.hh-optics canvas'))
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.locator(button).click()
    await dialog.waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.hh-cycle').waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const dockBottom = () =>
    page.locator('.tool-actions').evaluate((el) => el.getBoundingClientRect().bottom)
  assert.ok(Math.abs((await dockBottom()) - 834) < 2)
  await page.locator('main.reader').evaluate((el) => (el.scrollTop = 500))
  assert.ok(Math.abs((await dockBottom()) - 834) < 2)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (let i = 0; i < 3; i++) {
    await page.locator('.hh-cycle').click()
    const choice = await page.locator('.hh-choice').getAttribute('data-choice')
    if (choice === 'oled') {
      await page.waitForFunction(() => !document.querySelector('.hh-optics canvas'))
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  }
  await page.setViewportSize({ width: 320, height: 640 })
  await page.locator('.art-trigger').click()
  await page.locator('.art-popup').waitFor()
  const swatches = await page
    .locator('.art-swatches button')
    .evaluateAll((buttons) =>
      buttons.map((button) => ({ width: button.offsetWidth, height: button.offsetHeight })),
    )
  assert.ok(swatches.every(({ width, height }) => width >= 40 && height >= 40))
  await page.keyboard.press('Escape')
  await page.locator('.art-popup').waitFor({ state: 'hidden' })
  await page.locator('.hh-cycle').focus()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('.hh-choice input:checked:focus').waitFor({ state: 'attached' })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.locator('.hh-cycle:focus').waitFor()
  if (base.startsWith('http')) {
    await page.setViewportSize({ width: 1440, height: 900 })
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
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  mobile.on('pageerror', (e) => errors.push(String(e)))
  await mobile.goto(base)
  await mobile.locator('button[data-point]').first().waitFor({ state: 'attached' })
  await mobile.locator('.plot').first().scrollIntoViewIfNeeded()
  const box = await mobile.locator('.plot').first().boundingBox()
  const touchStart = await coordinates(mobile)
  const cdp = await mobile.context().newCDPSession(mobile)
  const pinch = (type, gap) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: gap
        ? [-1, 1].map((direction, id) => ({
            x: box.x + box.width / 2 + direction * gap,
            y: box.y + box.height / 2 + direction * gap,
            id,
          }))
        : [],
    })
  await pinch('touchStart', 20)
  for (let gap = 25; gap < 90; gap += 5) {
    await pinch('touchMove', gap)
    await mobile.waitForTimeout(18)
  }
  await pinch('touchEnd', 0)
  await mobile.waitForTimeout(350)
  assert.notDeepEqual(await coordinates(mobile), touchStart)
  await mobile.locator('[data-action=reset]').tap()
  assert.deepEqual(await coordinates(mobile), touchStart)
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('Disclosures, keyboard, interrupted transitions, ranking and reduced motion OK', base)
} finally {
  await browser.close()
}
