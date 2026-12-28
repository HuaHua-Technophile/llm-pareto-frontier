import { chromium } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const siteURL = process.argv[2] || 'http://127.0.0.1:18595/'
export const offlineURL = (base = '.') => pathToFileURL(join(base, 'dist/llm-pareto-frontier.html')).href
export const chartURL = process.argv[2] || offlineURL()
export const launchChrome = () => chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })

export async function openOffline(browser, errors, timeout, options, base) {
  const page = await browser.newPage({ ...options, offline: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(timeout)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.goto(offlineURL(base))
  await page.locator('#plot0 svg').waitFor()
  return page
}

export async function capture(target, name) {
  if (process.env.PARETO_CAPTURE)
    await target.screenshot({ path: join(tmpdir(), 'pareto-' + name + '.png') })
}
