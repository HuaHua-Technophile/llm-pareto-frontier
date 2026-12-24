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
  assert.equal(await page.locator('.hh-lens').count(), 1)
  assert.equal(await page.locator('main.reader .lens').count(), 0)
  assert.equal(
    await page.locator('#toolbar.sheet,.graph.sheet,#ranking.sheet,.overview-note.sheet').count(),
    4,
  )
  const canvas = await page.locator('.hh-optics canvas').elementHandle()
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
    assert.equal(await page.locator('.hh-lens').count(), 1)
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
    assert(await canvas.evaluate((el) => el === document.querySelector('.hh-optics canvas')))
    console.log(panel, 'CSS glass, closed without rebuilding the header')
  }
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForFunction(() => !document.querySelector('main.reader[data-overlayscrollbars]'))
  assert.equal(await main.evaluate((el) => getComputedStyle(el).overflowY), 'auto')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
