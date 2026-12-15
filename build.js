// Build one classic script with no dynamic imports or file:// module fetches.
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

const read = (f) => readFileSync(f, 'utf8')
const stack =
  [
    'JetBrains Mono',
    'JetBrains Mono NL',
    'Frontier Mono',
    'Cascadia Mono',
    'Consolas',
    'Menlo',
    'MiSans',
    'MiSans VF',
    'Frontier Sans',
    'Source Han Sans CN',
    'Noto Sans SC',
    'Microsoft YaHei',
    'PingFang SC',
    'Noto Sans CJK SC',
    'Yu Gothic',
  ]
    .map((name) => "'" + name + "'")
    .join(',') + ',system-ui,monospace'
const mirror = 'https://huahua-technophile.github.io/llm-pareto-frontier/_astro/'
const assets = readdirSync('dist/_astro')
// Keep glyph ranges so each browser requests only missing characters.
const faces = read('src/fonts.css')
  .replaceAll('\r\n', '\n')
  .replaceAll('JetBrains Mono', 'Frontier Mono')
  .replaceAll('font-family:MiSans', 'font-family:Frontier Sans')
  .replace(/url\(['"]?\.\/fonts\/([^'")]+)\.woff2['"]?\)/g, (_, stem) => {
    const asset = assets.find((f) => f.startsWith(stem + '.') && f.endsWith('.woff2'))
    if (!asset) throw Error('Missing font asset ' + stem)
    return 'url(' + mirror + asset + ')'
  })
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
    'import.meta.env.VITE_COMPACT_FILE': JSON.stringify(stack),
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
const compressed = gzipSync(
  JSON.stringify([js.code, css + 'html:root{--font:' + stack + '}', credits, faces]),
  { level: 9 },
)
// RFC 1952 OS field. Preserve the published Windows artifact's header on every CI host.
// The payload and CRC are identical across platforms, but this byte affects SHA-256.
compressed[9] = 10
const packed = compressed.toString('base64')
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src ${mirror}; img-src blob: data:; worker-src blob:; connect-src 'none'"><title>LLM Pareto Frontier</title><link rel="icon" href="data:,"></head><body><div id="app" style="min-height:100vh"></div>
<details style="padding:16px"><summary>Licenses</summary><pre style="font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>
<script>
(async()=>{
 const data='${packed}'
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const [app,css,credits,faces]=await new Response(stream).json()
 document.querySelector('pre').textContent=credits
 const style=document.createElement('style')
 style.textContent=css
 document.head.append(style)
 const web=document.createElement('style')
 // A system family can render normally even if local() cannot resolve its PostScript name.
 const probe=document.createElement('canvas').getContext('2d')
 const present=name=>{
   if(!probe)return false
   const width=base=>{
     probe.font='40px "' +name+ '",'+base
     return probe.measureText('WiIl.0123456789').width
   }
   return new Set(['serif','monospace','sans-serif','Arial','Courier New'].map(width)).size===1
 }
 const mono=['JetBrains Mono','JetBrains Mono NL'].some(present)
 const sans=['MiSans','MiSans VF'].some(present)
 web.textContent=faces.match(/@font-face[^}]+}/g).filter(rule=>rule.includes('Frontier Mono')?!mono:!sans).join('')
 const sync=()=>{if(navigator.onLine)document.head.append(web);else web.remove()}
 addEventListener('online',sync)
 addEventListener('offline',sync)
 sync()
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
