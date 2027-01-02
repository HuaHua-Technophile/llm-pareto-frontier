// Check the emitted HTML, not the Astro templates. Run after each build.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { records } from '../catalog.js'

const dir = process.argv[2] || 'dist'
const base = process.env.SITE_BASE || '/'
const site = 'https://pareto.hua31.com/'
const read = (path) => readFileSync(join(dir, path), 'utf8')
// Only the offline HTML may inline background assets.
const { sha256 } = JSON.parse(readFileSync('src/ui/huahua-ui/huahua-ui.json', 'utf8'))
const emitted = new Set(
  readdirSync(join(dir, '_astro'))
    .filter((name) => /\.(svg|webp)$/.test(name))
    .map((name) =>
      createHash('sha256')
        .update(readFileSync(join(dir, '_astro', name)))
        .digest('hex'),
    ),
)
for (const [name, hash] of Object.entries(sha256)) {
  if (/\.(svg|webp)$/.test(name)) assert.ok(emitted.has(hash), 'Missing external asset: ' + name)
}
const locales = ['zh-CN', 'en', 'es', 'pt', 'fr', 'ja', 'ru']
const prefix = (lang) => (lang === 'zh-CN' ? '' : lang + '/')
const urls = readdirSync(dir, { recursive: true })
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => name.endsWith('.html') && name !== 'llm-pareto-frontier.html')
const nativeTheme =
  /<head>\s*<meta charset="utf-8"\s*\/?>\s*<meta name="color-scheme" content="only dark"\s*\/?>/i
assert.match(read('llm-pareto-frontier.html'), nativeTheme, 'offline native theme')
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
assert.deepEqual(locs.sort(), urls.map((url) => site + url.replace(/index\.html$/, '')).sort())
assert.ok(read('robots.txt').includes(site + 'sitemap.xml'))
const ordinary = records.filter((r) => r.effort !== 'ultra')
const counts = {
  models: new Set(ordinary.map((r) => r.model.split(' / ')[0])).size,
  providers: new Set(ordinary.map((r) => r.vendor)).size,
  benchmarks: new Set(ordinary.map((r) => r.bench)).size,
}
for (const l of locales) {
  for (const route of [
    'index.html',
    'global.html',
    'compare/index.html',
    'reports/index.html',
    'methodology/index.html',
  ]) {
    assert.ok(urls.includes(prefix(l) + route), l + ' ' + route)
  }
  for (const [key, n] of Object.entries(counts)) {
    const section = prefix(l) + key + '/'
    assert.ok(urls.includes(section + 'index.html'), section)
    assert.equal(urls.filter((u) => u.startsWith(section)).length, n + 1, section)
  }
}
const checked = new Set()
for (const url of urls) {
  const html = read(url)
  assert.match(html, nativeTheme, url)
  assert.doesNotMatch(html, /darkreader-lock/i, url)
  const route = url.replace(/index\.html$/, '')
  const lang = html.match(/<html lang="([^"]+)"/)?.[1]
  assert.ok(locales.includes(lang), url)
  assert.ok(route.startsWith(prefix(lang)), url)
  const local = route.slice(prefix(lang).length)
  assert.ok(html.includes('rel="canonical" href="' + site + route + '"'), url)
  for (const l of [...locales, 'x-default']) {
    const alternate = site + (l === 'x-default' ? '' : prefix(l)) + local
    assert.ok(html.includes('hreflang="' + l + '" href="' + alternate + '"'), url + ' ' + l)
    assert.ok(locs.includes(alternate), alternate)
  }
  for (const key of [
    'name="description"',
    'property="og:title"',
    'name="twitter:card"',
    '<title>',
    '<h1',
  ]) {
    assert.ok(html.includes(key), url + ' ' + key)
  }
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)?.[1] ?? 'null',
  )
  assert.equal(schema?.url, site + route, url)
  assert.equal(schema.inLanguage, lang, url)
  assert.equal(schema.breadcrumb.itemListElement.at(-1).item, site + route, url)
  for (const [, href] of html.matchAll(/(?:href|src|component-url|renderer-url)="(\/[^"]*)"/g)) {
    if (checked.has(href)) continue
    assert.ok(href.startsWith(base), url + ' ' + href)
    const path = href.slice(base.length).split(/[?#]/)[0]
    assert.ok(
      existsSync(join(dir, path, path === '' || path.endsWith('/') ? 'index.html' : '')),
      url + ' ' + href,
    )
    checked.add(href)
  }
}
console.log('Validated', urls.length, 'localized pages and', checked.size, 'local targets', counts)
