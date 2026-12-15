// Build one classic script with no dynamic imports or file:// module fetches.
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

const read = (f) => readFileSync(f, 'utf8')
const bundle = await build({
  configFile: false,
  cacheDir: join(tmpdir(), 'pareto-vite'),
  plugins: [vue()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    modulePreload: false,
    lib: { entry: 'src/ui/offline.ts', name: 'Frontier', formats: ['iife'] },
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const outputs = (Array.isArray(bundle) ? bundle[0] : bundle).output
const js = outputs.find((o) => o.type === 'chunk')
const css = outputs.find((o) => o.fileName.endsWith('.css')).source
if (
  outputs.length !== 2 ||
  js.dynamicImports.length ||
  js.imports.length ||
  /url\((?!['"]?data:)/i.test(css)
)
  throw Error('External dependency in offline bundle: ' + outputs.map((x) => x.fileName))
const packages = new Map(['astro', '@astrojs/vue'].map((name) => [name, 'node_modules/' + name]))
for (const id of Object.keys(js.modules)) {
  if (!id.includes('node_modules')) continue
  let dir = dirname(id)
  while (dir.includes('node_modules')) {
    if (existsSync(join(dir, 'package.json'))) {
      const pkg = JSON.parse(read(join(dir, 'package.json')))
      if (pkg.name && pkg.version) {
        packages.set(pkg.name + '@' + pkg.version, dir)
        break
      }
    }
    dir = dirname(dir)
  }
}
const licenses = [
  'LLM Pareto Frontier',
  read('LICENSE'),
  'MiSans by Xiaomi · https://hyperos.mi.com/font/download',
  'JetBrains Mono',
  read('src/fonts/jb-LICENSE.txt'),
  'Font packaging',
  read('src/fonts/font-LICENSE.txt'),
]
for (const [name, dir] of [...packages.entries()].sort()) {
  const files = readdirSync(dir).filter((n) => /^(licen[sc]e|notice)([.-]|$)/i.test(n))
  licenses.push(name, ...files.map((f) => read(join(dir, f))))
  if (!files.length) console.warn('Check distribution terms:', name)
}
const credits = licenses.join('\n\n').replaceAll('\r\n', '\n')
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src blob: data:; worker-src blob:; connect-src 'none'"><title>LLM Pareto Frontier</title><link rel="icon" href="data:,"><style>${css}</style></head><body><div id="app" style="min-height:100vh"></div><details style="padding:16px"><summary>Licenses</summary><pre style="font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere">${credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre></details><script>${js.code.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
mkdirSync('dist', { recursive: true })
const name = 'llm-pareto-frontier.html'
writeFileSync('dist/licenses.txt', credits)
writeFileSync('dist/' + name, html)
writeFileSync('dist/SHA256SUMS', createHash('sha256').update(html).digest('hex') + '  ' + name + '\n')
for (const [label, body] of Object.entries({ html, js: js.code, css }))
  console.log(label, Buffer.byteLength(body), 'gzip', gzipSync(body).length)
