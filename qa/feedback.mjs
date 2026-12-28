import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const root = process.argv[2] || 'http://127.0.0.1:18595/'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const calls = []
  let code = 201
  await page.route('https://pc.hua31.com/api/feedback', async (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      assert(!req.headers().referer && !req.headers().cookie)
      calls.push(req.postDataJSON())
    }
    await route.fulfill({
      status: code,
      json: { ok: code === 201 },
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })
  const langs = ['zh-CN', 'en', 'es', 'fr', 'pt', 'ru', 'ja']
  const labels = new Set()
  for (const [i, lang] of [...langs, 'zh-CN', 'zh-CN'].entries()) {
    const offline = i === 8
    const url = offline
      ? pathToFileURL('dist/llm-pareto-frontier.html').href
      : root + (lang === 'zh-CN' ? '' : lang + '/') + (i % 2 ? 'models/' : '') + '?lang=' + lang
    const mode = ['light', 'dark', 'oled'][i % 3]
    if (i === 0)
      await page.addInitScript(() =>
        localStorage.setItem('frontier.theme', new URL(location.href).searchParams.get('qaTheme')),
      )
    await page.setViewportSize({ width: i % 2 === 0 ? 360 : 1280, height: 720 })
    await page.goto(url + (offline ? '?' : '&') + 'qaTheme=' + mode)
    const button = page.locator('.feedback-link')
    if (offline) {
      await page.waitForSelector('.plot svg')
      assert.equal(await button.count(), 0)
      continue
    }
    labels.add(await button.innerText())
    const before = page.url(),
      initial = calls.length
    await button.click()
    const dialog = page.locator('.feedback-dialog')
    const input = dialog.locator('textarea')
    const send = dialog.locator('.el-button--primary')
    await input.waitFor()
    await page.waitForTimeout(320)
    assert.equal(before, page.url())
    assert.equal(initial, calls.length)
    assert.equal(await dialog.locator('input,textarea').count(), 1)
    assert.equal(await send.isDisabled(), true)
    if (i === 0) {
      const grip = dialog.locator('.size-grip')
      const height = await input.evaluate((el) => el.offsetHeight)
      await grip.press('ArrowDown')
      assert.ok((await input.evaluate((el) => el.offsetHeight)) > height)
      await grip.press('Enter')
      assert.equal(await input.evaluate((el) => el.offsetHeight), height)
      for (const invalid of [
        '\u200b \u200d\ufeff',
        'HTTP://a www.b Https://c WWW.d',
        '🚀'.repeat(2001),
      ]) {
        await input.fill(invalid)
        assert.equal(await send.isDisabled(), true)
        assert.equal(await input.inputValue(), invalid)
      }
      await input.fill('🚀'.repeat(2000))
      assert.equal(await send.isDisabled(), false)
      assert.match(await dialog.locator('#feedback-limit').innerText(), /2000 \/ 2000/)
      await input.fill('abc')
      await input.press('ArrowLeft')
      await input.press('x')
      assert.equal(await input.inputValue(), 'abxc')
      assert.equal(await input.evaluate((el) => el.selectionStart), 3)
      await input.fill('https://a HTTP://b www.c')
      assert.equal(await send.isDisabled(), false)
      assert.equal(initial, calls.length)
    }
    assert(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth))
    console.log(
      lang,
      await dialog.evaluate((d) => [
        getComputedStyle(d).backgroundColor,
        getComputedStyle(d.querySelector('textarea')).color,
      ]),
    )
    // color-mix may serialize as color(srgb …). Check the painted RGBA instead.
    const rgba = await dialog.evaluate((d) => {
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.fillStyle = getComputedStyle(d).backgroundColor
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    })
    const expected = {
      light: [255, 255, 255],
      dark: i % 2 ? [24, 28, 37] : [16, 25, 35],
      oled: [0, 0, 0],
    }[mode]
    assert.ok(expected.every((v, index) => Math.abs(v - rgba[index]) <= 1))
    // Reduced motion disables the renderer but preserves static blur outside OLED.
    assert.equal(rgba[3], mode === 'oled' ? 255 : Math.round(255 * 0.82))
    assert.equal(
      await dialog.evaluate((d) => getComputedStyle(d).backdropFilter),
      mode === 'oled' ? 'none' : 'blur(16px)',
    )
    assert.equal(await page.locator('.panel-optics canvas').count(), 0)
    await dialog.screenshot({ path: join(tmpdir(), 'pareto-dialog-' + i + '.png') })
    const content = 'Feedback ' + lang
    await input.fill('  ' + content + '  ')
    for (code of i === 7 ? [422, 429, 503, 201] : [i % 2 ? 409 : 201]) {
      await send.click()
      await page.waitForFunction(() =>
        document.querySelector('.feedback-dialog [role=status]').textContent.trim(),
      )
      assert.deepEqual(calls.at(-1), { content, project: 'pareto', version })
      if ([409, 201].includes(code)) {
        await dialog.locator('.receipt').waitFor()
        await dialog.locator('.el-dialog__footer button:focus').waitFor()
      } else assert.equal((await input.inputValue()).trim(), content)
    }
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  assert.equal(labels.size, 7)
  assert.equal(calls.length, 11)
  console.log('PASS', labels, calls.length)
} finally {
  await browser.close()
}
