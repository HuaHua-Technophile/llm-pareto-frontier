import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = process.argv[2] || 'http://127.0.0.1:18595/'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const langs = ['', 'en/', 'es/', 'fr/', 'pt/', 'ru/', 'ja/']
const sections = ['models/', 'providers/', 'benchmarks/', 'compare/', 'methodology/', 'reports/']
const themes = ['light', 'dark', 'oled']
const widths = [320, 390, 1440, 2560]
try {
  const errors = []
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const theme = new URL(location.href).searchParams.get('qaTheme')
    if (theme) localStorage.setItem('frontier.theme', theme)
  })
  let checks = 0
  for (const [index, lang] of langs.entries()) {
    for (const [column, section] of sections.entries()) {
      const width = widths[(index + column) % widths.length]
      const theme = themes[(index + column) % themes.length]
      await page.setViewportSize({ width, height: 900 })
      const url = new URL(lang + section, base)
      url.searchParams.set('qaTheme', theme)
      await page.goto(url.href)
      await page.locator('.directory-locale').waitFor()
      const result = await page.evaluate(() => {
        const nav = document.querySelector('.directory-links')
        const current = nav.querySelector('[aria-current]')
        const r = current.getBoundingClientRect()
        const b = nav.getBoundingClientRect()
        return {
          width: document.documentElement.scrollWidth,
          summary: document.querySelector('.directory-summary').offsetHeight,
          theme: document.documentElement.dataset.theme,
          header: document.querySelector('header').offsetHeight,
          navVisible: r.left >= b.left - 2 && r.right <= b.right + 2,
          metrics: [...document.querySelectorAll('.metric[style]')].every((el) => {
            const fill = parseFloat(el.style.getPropertyValue('--metric'))
            return fill >= 0 && fill <= 100
          }),
        }
      })
      assert.equal(result.width, width, `${lang}${section}`)
      assert.equal(result.theme, theme, `${lang}${section}`)
      assert.ok(result.header < 80 && result.navVisible, JSON.stringify({ lang, section, result }))
      assert.ok(result.summary < 360 && result.metrics, JSON.stringify(result))
      if (section === 'models/') {
        const rows = page.locator('table.index tbody tr')
        const count = await rows.count()
        const filter = page.locator('.directory-filter input')
        await filter.fill('Anthropic')
        const matching = await rows.filter({ visible: true }).count()
        assert.ok(matching > 0 && matching < count)
        assert.equal(
          await page.locator('.directory-filter output').innerText(),
          `${matching} / ${count}`,
        )
        await filter.fill('no-result-xyz987')
        assert.equal(await rows.filter({ visible: true }).count(), 0)
        await filter.fill('Radar 4')
        assert.ok((await rows.filter({ visible: true }).count()) > 0)
        await filter.fill('')
        assert.equal(await rows.filter({ visible: true }).count(), count)
        const scroll = page.locator('.scroll').first()
        await scroll.evaluate((el) => (el.scrollTop = 320))
        assert.ok(
          await scroll.evaluate((el) => {
            const header = el.querySelector('thead th').getBoundingClientRect()
            const rect = el.getBoundingClientRect()
            return Math.abs(header.top - rect.top) < 3
          }),
        )
      }
      if (section === 'benchmarks/' && width <= 390) {
        const scroll = page.locator('.scroll').first()
        assert.ok(await scroll.evaluate((el) => el.scrollWidth > el.clientWidth))
        assert.ok(
          await page
            .locator('.benchmark-index tbody tr td:last-child')
            .first()
            .evaluate((el) => el.clientWidth >= 150),
        )
        const cell = page.locator('.benchmark-index tbody tr th').first()
        const left = await cell.evaluate((el) => el.getBoundingClientRect().left)
        await scroll.evaluate((el) => (el.scrollLeft = el.scrollWidth))
        assert.ok(Math.abs((await cell.evaluate((el) => el.getBoundingClientRect().left)) - left) < 2)
      }
      if (section === 'methodology/') {
        assert.equal(await page.locator('.method-flow > li').count(), 4)
        assert.equal(await page.locator('.flow-outputs > strong').count(), 2)
        assert.ok(
          await page.locator('.method-flow').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        )
      }
      if (!lang && [320, 390, 1440, 2560].includes(width))
        await page.screenshot({
          path: join(tmpdir(), `pareto-directory-${width}-${section.slice(0, -1)}-${theme}.png`),
        })
      checks++
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(new URL('models/', base).href)
  const nav = page.locator('.directory-links')
  for (const link of [nav.locator('a').last(), nav.locator('a').first()]) {
    await link.focus()
    assert.ok(
      await link.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const b = el.parentElement.getBoundingClientRect()
        return r.left >= b.left - 2 && r.right <= b.right + 2
      }),
    )
  }
  await page.locator('.directory-locale').click()
  const locales = page.locator('.directory-locales.el-popper:visible')
  await locales.waitFor()
  assert.equal(await locales.locator('li').count(), 7)
  await locales.locator('[lang=en]').click()
  await page.waitForURL(new URL('en/models/', base).href)
  await page.locator('table.index tbody tr').filter({ hasText: 'GPT-6.2 Sol' }).locator('th a').click()
  const qualification = page.locator('#model-qualification .tests')
  assert.ok((await qualification.count()) > 1)
  await qualification.nth(1).locator('summary').press('Enter')
  assert.equal(await qualification.nth(1).getAttribute('open'), '')
  assert.ok((await qualification.nth(1).locator('li[data-pass]').count()) > 0)
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.locator('#model-qualification').scrollIntoViewIfNeeded()
    await page.screenshot({ path: join(tmpdir(), `pareto-directory-qualification-${width}.png`) })
  }
  await page.goto(new URL('en/benchmarks/radar_4/', base).href)
  const sourceTable = page.locator('table').first()
  assert.ok((await sourceTable.locator('thead').innerText()).includes('$/question'))
  assert.ok((await sourceTable.locator('thead').innerText()).toLowerCase().includes('version'))
  assert.equal(await sourceTable.locator('tbody tr').first().locator('td, th').count(), 8)
  assert.ok((await sourceTable.locator('.metric[style]').count()) > 0)
  await page.evaluate(() => {
    localStorage.setItem('frontier.background', '#e7a29b')
    localStorage.setItem('frontier.theme', 'light')
  })
  await page.goto(base)
  await page.locator('.plot svg').first().waitFor()
  assert.equal(await page.locator('html').getAttribute('data-background'), '#e7a29b')
  await page.locator('a.library').click()
  await page.locator('.directory-locale').waitFor()
  assert.equal(await page.locator('html').getAttribute('data-background'), '#e7a29b')
  assert.equal(
    await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(231, 162, 155)',
  )
  await page.locator('.hh-choice label').nth(2).click()
  assert.equal(
    await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(0, 0, 0)',
  )
  await page.locator('.hh-choice label').nth(0).click()
  assert.equal(
    await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(231, 162, 155)',
  )
  await page.locator('.art-trigger').click()
  await page.locator('.art-gallery [aria-pressed=false]').first().click()
  assert.equal(await page.locator('html').getAttribute('data-background'), null)
  assert.equal(await page.evaluate(() => localStorage.getItem('frontier.background')), null)
  await page.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log(
    `PASS: ${checks} localized directory views, search, sticky headers, keyboard navigation, language switch, qualification and raw score/cost`,
  )
} finally {
  await browser.close()
}
