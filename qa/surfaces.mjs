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
  const strip = await page.evaluate(
    () => window.__liquidGLRenderer__.lenses.find((l) => l.el.matches('.hh-header')).options,
  )
  for (const [key, value] of Object.entries({
    refraction: 0.007,
    aberration: 0,
    bevelDepth: 0.084,
    bevelWidth: 0.108,
    frost: 4.2,
    shadow: true,
    specular: true,
    reveal: 'none',
    tilt: false,
    tiltFactor: 5,
    tiltEase: 400,
    draggable: false,
    interaction: 'none',
    interactionStrength: 5,
    interactionRadius: 2.4,
    interactionViscosity: 0.5,
    magnify: 1.3,
    tint: [0, 0, 0, 0.02],
    helper: false,
  }))
    assert.deepEqual(strip[key], value, key)
  await page.mouse.move(120, 14, { steps: 4 })
  assert.equal(await header.evaluate((el) => getComputedStyle(el).transform), 'none')
  await page.mouse.move(240, 260)
  await header.evaluate((el) => (el.style.height = '161px'))
  await page.waitForFunction(
    () => window.__liquidGLRenderer__.lenses.find((l) => l.el.matches('.hh-header')).options.tilt,
  )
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
  await page.mouse.move(240, 280)
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.hh-optics canvas').length === 1 &&
      Math.abs(document.querySelector('header.lens').getBoundingClientRect().top - 4) < 0.1,
  )
  await header.evaluate((el) => el.style.removeProperty('height'))
  await page.waitForFunction(
    () => !window.__liquidGLRenderer__.lenses.find((l) => l.el.matches('.hh-header')).options.tilt,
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
        const slim = box.width >= box.height * 4 && box.height <= 160
        if (
          item.options.shadow !== slim ||
          item.options.tilt ||
          item.options.refraction !== (slim ? 0.007 : 0.008)
        )
          return Infinity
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
    ...(url.startsWith('http') ? [['.feedback-link', '.feedback-dialog']] : []),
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
  await page.setViewportSize({ width: 320, height: 740 })
  await page.waitForTimeout(450)
  await page.locator('.overview-note').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForFunction(() =>
    window.__liquidGLRenderer__?.lenses.some(
      (l) => l.el.dataset.material === 'summary' && l.el.offsetWidth,
    ),
  )
  const summary = await page.evaluate(
    () =>
      window.__liquidGLRenderer__.lenses.find(
        (l) => l.el.dataset.material === 'summary' && l.el.offsetWidth,
      ).options,
  )
  for (const [key, value] of Object.entries({
    refraction: 0.1,
    bevelDepth: 0.037,
    bevelWidth: 0.027,
    frost: 1,
    shadow: true,
    tilt: false,
    reveal: 'fade',
    interaction: 'fluid',
    interactionStrength: 0.18,
    interactionRadius: 0.48,
    interactionViscosity: 0.5,
    magnify: 1.3,
  }))
    assert.deepEqual(summary[key], value, key)
  console.log('Small summary fluid settings OK')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForFunction(() => !document.querySelector('main.reader[data-overlayscrollbars]'))
  assert.equal(await main.evaluate((el) => getComputedStyle(el).overflowY), 'auto')
  for (const [mode, background] of [
    ['dark', '#ffffff'],
    ['light', '#000000'],
  ]) {
    const custom = await browser.newPage({ viewport: { width: 960, height: 760 } })
    custom.on('pageerror', (e) => errors.push(e.message))
    await custom.addInitScript(
      ({ mode, background }) => {
        localStorage.setItem('frontier.theme', mode)
        localStorage.setItem('frontier.background', background)
        localStorage.setItem('frontier.accent', mode === 'dark' ? '#000000' : '#ffffff')
      },
      { mode, background },
    )
    await custom.goto(url)
    await custom.waitForSelector('html[data-optics=liquid]')
    for (const surface of [custom.locator('header.lens'), custom.locator('.graph.sheet').first()]) {
      const alpha = await surface.evaluate((el) => {
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.fillStyle = getComputedStyle(el).backgroundColor
        ctx.fillRect(0, 0, 1, 1)
        return ctx.getImageData(0, 0, 1, 1).data[3]
      })
      assert.ok(alpha >= 235)
    }
    assert.equal(await custom.evaluate(() => localStorage.getItem('frontier.background')), background)
    const accents = await custom.evaluate(() => ({
      raw: localStorage.getItem('frontier.accent'),
      rendered: getComputedStyle(document.body).getPropertyValue('--accent').trim(),
    }))
    assert.equal(accents.raw, mode === 'dark' ? '#000000' : '#ffffff')
    assert.notEqual(accents.rendered, accents.raw)
    await custom.locator('.art-trigger').click()
    const gallery = custom.locator('.art-gallery button')
    assert.equal(await custom.locator('.art-gallery button[aria-pressed=true]').count(), 0)
    const current = await custom.evaluate(() => Number(document.documentElement.dataset.artwork))
    await gallery.nth(current).click()
    await custom.waitForFunction(() => !document.documentElement.dataset.background)
    assert.equal(await gallery.nth(current).getAttribute('aria-pressed'), 'true')
    await custom.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
