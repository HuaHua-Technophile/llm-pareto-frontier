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
  await page.waitForSelector('html[data-optics=liquid] main.lens[data-overlayscrollbars]')
  const main = page.locator('main.lens')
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
    const popup = page.locator(panel + '[data-optical-panel=ready]')
    await popup.waitFor()
    await page.waitForFunction((s) => {
      const el = document.querySelector(s)
      const stage = el?.closest('.el-overlay')?.querySelector('.panel-optics')
      const canvas = stage?.querySelector('canvas')
      const a = el?.getBoundingClientRect(),
        b = stage?.querySelector('.hh-lens')?.getBoundingClientRect()
      return (
        canvas &&
        getComputedStyle(canvas).visibility === 'visible' &&
        getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' &&
        ['x', 'y', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) <= 1)
      )
    }, panel)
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
    console.log(panel, 'aligned, closed and released')
  }
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForFunction(() => !document.querySelector('main.lens[data-overlayscrollbars]'))
  assert.equal(await main.evaluate((el) => getComputedStyle(el).overflowY), 'auto')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
