import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'

const url = process.argv[2] || pathToFileURL('dist/llm-pareto-frontier.html').href
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  ignoreDefaultArgs: ['--hide-scrollbars'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1110, height: 625 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.resourceType() === 'font') errors.push(r.url())
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('html[data-optics=liquid] main.reader[data-overlayscrollbars]')
  const main = page.locator('main.reader')
  assert.equal(await page.locator('.hh-header').count(), 1)
  assert.equal(await page.locator('main.reader .lens').count(), 0)
  assert.equal(
    await page.locator('#toolbar.sheet,.graph.sheet,#ranking.sheet,.overview-note.sheet').count(),
    4,
  )
  // Pointer entry temporarily inserts a mirror before the actual renderer.
  const canvas = await page.evaluateHandle(() => window.__liquidGLRenderer__.canvas)
  assert((await page.locator('.hh-sheet:visible').count()) >= 3)
  const header = page.locator('header.lens')
  await page.mouse.move(240, 160)
  await page.mouse.move(120, 14, { steps: 4 })
  await page.waitForFunction(() => {
    const bar = document.querySelector('header.lens')
    const lens = document.querySelector('.hh-header')
    const transform = getComputedStyle(lens).transform
    return (
      transform !== 'none' &&
      lens.style.transform === bar.style.getPropertyValue('--lens-transform') &&
      getComputedStyle(bar).transform !== 'none' &&
      !!lens.style.transform &&
      !!bar.style.getPropertyValue('--lens-transform')
    )
  })
  await page.mouse.move(240, 160)
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.hh-optics canvas').length === 1 &&
      Math.abs(document.querySelector('header.lens').getBoundingClientRect().top - 4) < 0.1,
  )
  assert.equal(await header.count(), 1)
  console.log('Header tilt, foreground sync and return OK')
  for (const scroller of [main, page.locator('.ranklist')]) {
    assert.equal(await scroller.locator(':scope > .os-scrollbar-vertical').count(), 1)
    assert(
      await scroller.evaluate((el) => {
        el.scrollTop = el.scrollHeight
        const atEnd = el.scrollTop > 0 && Math.abs(el.scrollTop + el.clientHeight - el.scrollHeight) < 2
        el.scrollTop = 0
        return atEnd
      }),
    )
  }
  const delta = await main.evaluate(async (reader) => {
    const viewport = reader.getBoundingClientRect()
    let worst = 0
    for (const offset of [40, 240, 640, reader.scrollHeight, 150, 0]) {
      reader.scrollTop = offset
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const boxes = [...reader.querySelectorAll('.sheet')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.bottom > viewport.top && r.top < viewport.bottom)
      const active = window.__liquidGLRenderer__.lenses.filter(
        (l) => l.el.matches('.hh-sheet') && l.el.offsetWidth,
      )
      if (!boxes.length || boxes.length !== active.length) return Infinity
      for (const [i, box] of boxes.entries()) {
        const item = active[i]
        if (item.options.shadow || item.options.tilt) return Infinity
        const rect = item.rectPx
        worst = Math.max(
          worst,
          Math.abs(rect.left - box.left),
          Math.abs(rect.width - box.width),
          Math.abs(rect.top - Math.max(box.top, viewport.top)),
          Math.abs(rect.top + rect.height - Math.min(box.bottom, viewport.bottom)),
        )
      }
    }
    return worst
  })
  assert(delta < 1, 'Card lens geometry error: ' + delta)
  console.log('Maximum card drift (px)', delta)
  await page.locator('.language-select').click()
  const menu = page.locator('.el-select__popper:visible')
  assert.deepEqual(
    await menu.evaluate((el) => [
      getComputedStyle(el).backdropFilter,
      getComputedStyle(el).boxShadow,
      el.querySelectorAll('canvas').length,
    ]),
    ['blur(16px)', 'none', 0],
  )
  await page.keyboard.press('Escape')
  for (const [button, panel] of [
    ['#filters', '.filters-panel'],
    ['#weights-open', '.weights-panel'],
    ['#share', '.share-panel'],
    ['.feedback-link', '.feedback-dialog'],
  ]) {
    await page.locator(button).click()
    const popup = page.locator(panel)
    await popup.waitFor()
    assert.equal(await popup.evaluate((el) => getComputedStyle(el).backdropFilter), 'blur(16px)')
    assert.equal(await page.locator('.panel-optics').count(), 0)
    assert.equal(await page.locator('.hh-header').count(), 1)
    if (button === '#weights-open') {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        popup.getByText('导出设置', { exact: true }).click(),
      ])
      assert.equal(download.suggestedFilename(), 'weights.json')
      const bytes = await readFile(await download.path())
      assert.ok(JSON.parse(bytes.toString()).w)
      const [file] = await Promise.all([
        page.waitForEvent('filechooser'),
        popup.getByText('导入设置', { exact: true }).click(),
      ])
      await file.setFiles({ name: 'weights.json', mimeType: 'application/json', buffer: bytes })
      await page.waitForTimeout(300)
      assert.equal(await page.locator('.el-message--error').count(), 0)
    }
    await page.keyboard.press('Escape')
    await page.locator(panel).waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.panel-optics').count(), 0)
    assert(await canvas.evaluate((el) => el === window.__liquidGLRenderer__.canvas && el.isConnected))
    console.log(panel, 'CSS glass, closed without rebuilding the header')
  }
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForFunction(() => !document.querySelector('main.reader[data-overlayscrollbars]'))
  assert.equal(await main.evaluate((el) => getComputedStyle(el).overflowY), 'auto')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
