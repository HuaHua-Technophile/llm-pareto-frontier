// Build one classic script with no dynamic imports or file:// module fetches.
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

const read = (f) => readFileSync(f, 'utf8')
// Store the shared message keys once. Verify each locale before dropping the repeated keys.
function compactLocales() {
  const files = readdirSync('src/locales')
    .filter((f) => f.endsWith('.json'))
    .sort()
  const locales = files.map((file) => JSON.parse(read('src/locales/' + file)))
  const keys = Object.keys(locales[0])
  const values = locales.map((dict, i) => {
    if (Object.keys(dict).length !== keys.length || keys.some((key) => !Object.hasOwn(dict, key)))
      throw Error('Translation keys: ' + files[i])
    return keys.map((key) => dict[key])
  })
  return (
    'const keys=' +
    JSON.stringify(keys) +
    ',files=' +
    JSON.stringify(files) +
    ';export default Object.fromEntries(' +
    JSON.stringify(values) +
    '.map((row,i)=>["../locales/"+files[i],Object.fromEntries(row.map((text,j)=>[keys[j],text]))]))'
  )
}
const bundle = await build({
  configFile: false,
  cacheDir: join(tmpdir(), 'pareto-vite'),
  plugins: [
    vue(),
    {
      name: 'compact-locales',
      enforce: 'pre',
      load(id) {
        if (id.replaceAll('\\', '/').endsWith('/src/ui/dictionaries.ts')) return compactLocales()
      },
    },
  ],
  define: {
    // The offline IIFE has no module URL for resolving Vite's inlined assets.
    'import.meta.url': 'document.baseURI',
    'process.env.NODE_ENV': '"production"',
  },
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
const licenses = ['LLM Pareto Frontier', read('LICENSE')]
for (const [name, dir] of [...packages.entries()].sort()) {
  const files = readdirSync(dir).filter((n) => /^(licen[sc]e|notice)([.-]|$)/i.test(n))
  licenses.push(name, ...files.map((f) => read(join(dir, f))))
  // The npm distribution retains the attribution header, but omits LICENSE.
  if (name.startsWith('overlayscrollbars@') && !files.length)
    licenses.push(read('licenses/overlayscrollbars.txt'))
  else if (!files.length) console.warn('Check distribution terms:', name)
}
const credits = licenses.join('\n\n').replaceAll('\r\n', '\n')
if (
  readdirSync('dist', { recursive: true }).some((name) => /\.(woff2?|otf|ttf)$/i.test(name)) ||
  /@font-face/i.test(css)
)
  throw Error('Unexpected web font')
const compressed = gzipSync(JSON.stringify([js.code, css, credits]), { level: 9 })
// RFC 1952 OS field. Preserve the published Windows artifact's header on every CI host.
// The payload and CRC are identical across platforms, but this byte affects SHA-256.
compressed[9] = 10
const packed = compressed.toString('base64')
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="color-scheme" content="only dark"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'none'; img-src blob: data:; worker-src blob:; connect-src 'none'"><title>LLM Pareto Frontier</title><link rel="icon" href="data:,"><style>${read('src/theme-start.css')}</style><script>${read('src/theme-start.js')}</script></head><body><div id="app" style="min-height:100vh"></div>
<details style="padding:16px"><summary>Licenses</summary><pre style="font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>
<script>
(async()=>{
 const data='${packed}'
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const [app,css,credits]=await new Response(stream).json()
 document.querySelector('pre').textContent=credits
 const style=document.createElement('style')
 style.textContent=css
 document.head.append(style)
 const script=document.createElement('script')
 script.textContent=app
 document.body.append(script)
 script.remove()
})().catch(e=>{document.getElementById('app').textContent='LLM Pareto Frontier · '+e.message})
</script></body></html>`
mkdirSync('dist', { recursive: true })
const name = 'llm-pareto-frontier.html'
writeFileSync('dist/licenses.txt', credits)
writeFileSync('dist/' + name, html)
writeFileSync('dist/SHA256SUMS', createHash('sha256').update(html).digest('hex') + '  ' + name + '\n')
for (const [label, body] of Object.entries({ html, js: js.code, css }))
  console.log(label, Buffer.byteLength(body), 'gzip', gzipSync(body).length)
