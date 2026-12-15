import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const site = 'https://pareto.hua31.com/'
const base = process.env.SITE_BASE || '/'
const cache = join(tmpdir(), 'pareto-astro', String(process.pid))
const metadata = {
  name: 'pareto-index',
  hooks: {
    'astro:build:done'({ dir }) {
      const files = readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.html'))
      // Start Vue and the chart dependencies before Astro hydrates the island.
      const assets = readdirSync(new URL('_astro/', dir)).filter((n) =>
        /^(App|model|client)\..+\.js$/.test(n),
      )
      for (const name of files) {
        const url = new URL(name.replaceAll('\\', '/'), dir)
        const html = readFileSync(url, 'utf8')
        if (!html.includes('<astro-island ')) continue
        const preload = assets
          .map((file) => '<link rel="modulepreload" href="' + base + '_astro/' + file + '">')
          .join('')
        writeFileSync(url, html.replace('</head>', preload + '</head>'))
      }
      const urls = files.map((name) => name.replaceAll('\\', '/').replace(/index\.html$/, '')).sort()
      const xml = urls.map((url) => '<url><loc>' + site + url + '</loc></url>').join('\n')
      writeFileSync(
        new URL('sitemap.xml', dir),
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          xml +
          '\n</urlset>\n',
      )
      writeFileSync(
        new URL('robots.txt', dir),
        'User-agent: *\nAllow: /\nSitemap: ' + site + 'sitemap.xml\n',
      )
      copyFileSync('docs/preview.png', new URL('preview.png', dir))
    },
  },
}
export default defineConfig({
  site,
  base,
  output: 'static',
  build: { format: 'preserve' },
  integrations: [vue(), metadata],
  cacheDir: cache,
  vite: { build: { assetsInlineLimit: 0 }, cacheDir: join(cache, 'vite') },
  devToolbar: { enabled: false },
})
