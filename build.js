import { readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync } from 'node:fs'
const root = 'https://huahua-technophile.github.io/llm-pareto-frontier/'
const load = (f) => read(f, 'utf8').replaceAll('\r\n', '\n')
import { records, excluded, reviews } from './catalog.js'
const data = [records, [], excluded, reviews]
const code = ['engine', 'aa', 'state', 'chart', 'review', 'app', 'weights']
  .map((f) => load('src/' + f + '.js').replace(/^export /gm, ''))
  .join('\n')
const html = load('src/page.html')
  .replaceAll('%ROOT%', root)
  .replace('%STYLE%', () => load('src/style.css'))
  .replace(
    '%JS%',
    () => 'const datasets=' + JSON.stringify(data).replaceAll('<', '\\u003c') + ';\n' + code,
  )
mkdirSync('dist', { recursive: true })
write('dist/index.html', html)
write('dist/llm-pareto-frontier.html', html)
copyFileSync('docs/preview.png', 'dist/preview.png')
write(
  'dist/sitemap.xml',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    root +
    '</loc></url></urlset>',
)
write('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + root + 'sitemap.xml\n')
