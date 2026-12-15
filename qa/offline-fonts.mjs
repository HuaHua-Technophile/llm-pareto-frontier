import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const original = 'dist/llm-pareto-frontier.html'
const html = readFileSync(original, 'utf8')
assert.ok(Buffer.byteLength(html) < 1024 * 1024)
const encoded = html.match(/const data='([^']+)'/)[1]
const data = gunzipSync(Buffer.from(encoded, 'base64')).toString()
assert.ok(!data.includes('data:font/'))
// Simulate a machine without either primary family, leaving URLs and fallback families intact.
const absent = data
  .replaceAll('JetBrains Mono', 'TestMissingMono')
  .replaceAll('MiSans', 'TestMissingSans')
  .replaceAll('/TestMissingSansVF.', '/MiSansVF.')
const mock = join(mkdtempSync(join(tmpdir(), 'pf-fonts-')), 'llm-pareto-frontier.html')
writeFileSync(
  mock,
  html
    .replaceAll('JetBrains Mono', 'TestMissingMono')
    .replaceAll('MiSans', 'TestMissingSans')
    .replace(encoded, gzipSync(absent).toString('base64')),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mode of ['installed', 'offline', 'blocked', 'online']) {
    const page = await browser.newPage({ offline: mode === 'offline', reducedMotion: 'reduce' })
    const requests = [],
      errors = []
    page.on('request', (r) => {
      if (/^http/.test(r.url())) requests.push(r.url())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    if (mode === 'blocked') await page.route('**/*.woff2', (r) => r.abort())
    await page.goto(pathToFileURL(mode === 'installed' ? original : mock).href)
    await page.waitForSelector('.plot svg text')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(350)
    const client = await page.context().newCDPSession(page)
    await client.send('DOM.enable')
    await client.send('CSS.enable')
    const { root } = await client.send('DOM.getDocument')
    const { nodeIds } = await client.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: '.plot svg text',
    })
    const fonts = new Map()
    for (const nodeId of nodeIds)
      for (const f of (await client.send('CSS.getPlatformFontsForNode', { nodeId })).fonts)
        fonts.set(f.familyName, f.isCustomFont)
    console.log(mode, requests.length, fonts)
    assert.ok(
      requests.every((url) =>
        /^https:\/\/huahua-technophile\.github\.io\/llm-pareto-frontier\/_astro\/[\w.-]+\.woff2$/.test(
          url,
        ),
      ),
    )
    if (mode === 'installed' || mode === 'offline') assert.equal(requests.length, 0)
    else assert.ok(requests.length > 0)
    if (mode === 'installed' || mode === 'online') {
      for (const key of ['JetBrains Mono', 'MiSans'])
        assert.ok(
          [...fonts].some(([font, custom]) => font.startsWith(key) && custom === (mode === 'online')),
        )
    } else {
      assert.ok([...fonts.keys()].some((k) => /Cascadia|Consolas|Menlo/.test(k)))
      assert.ok([...fonts.keys()].some((k) => /Source Han|Noto Sans|YaHei|PingFang/.test(k)))
    }
    for (const kind of ['svg', 'png']) {
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.click('[data-action=' + kind + ']'),
      ])
      const bytes = readFileSync(await dl.path())
      if (kind === 'svg') {
        assert.ok(bytes.includes('Cascadia Mono') && bytes.includes('Microsoft YaHei'))
        assert.ok(!bytes.includes('woff2'))
      } else assert.equal(bytes.readUInt32BE(0), 0x89504e47)
    }
    if (mode === 'installed' || mode === 'offline') assert.equal(requests.length, 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
