import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const languages = ['zh-CN', 'en', 'es', 'pt', 'fr', 'ja', 'ru']
const readme = lang => lang === 'en' ? 'README.md' : 'README.' + lang + '.md'
const read = file => readFileSync(file, 'utf8')

test('all localized READMEs link to the other six languages and the matching site', () => {
  for (const lang of languages) {
    const md = read(readme(lang))
    assert.ok(md.includes('/?lang=' + lang + ')'))
    assert.ok(existsSync('docs/banner.svg'))
    assert.equal(md.match(/^!\[[^\n]+\]\(([^)]+)\)/)?.[1], 'https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg')
    for (const other of languages)
      if (other !== lang) assert.ok(md.includes('(' + readme(other) + ')'))
    for (const [, path] of md.matchAll(/\]\(([^)]+)\)/g))
      if (!path.startsWith('https://')) assert.ok(existsSync(path), path)
  }
})

test('offline dictionaries share all keys and contain nonempty translations', () => {
  let keys
  for (const lang of languages.slice(1)) {
    const dict = JSON.parse(read('src/locales/' + lang + '.json'))
    keys ??= Object.keys(dict).sort()
    assert.deepEqual(Object.keys(dict).sort(), keys)
    for (const text of Object.values(dict)) assert.ok(text.trim())
  }
})
