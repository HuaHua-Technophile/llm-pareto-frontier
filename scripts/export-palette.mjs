// Run from the repository root. Vue hosts vendor the two source files.
// Static hosts receive one browser module and stylesheet, with no CDN dependency.
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { copyFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [format, destination] = process.argv.slice(2)
if (!destination || !['vue', 'static'].includes(format)) {
  throw new Error('Usage: node scripts/export-palette.mjs <vue|static> <existing directory>')
}
if (format === 'vue') {
  for (const file of ['ArtMenu.vue', 'artwork.ts']) {
    await copyFile(join('src/ui', file), join(destination, file))
  }
} else {
  await copyFile('node_modules/vue/LICENSE', join(destination, 'vue-LICENSE.txt'))
  const result = await build({
    configFile: false,
    plugins: [vue()],
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      write: false,
      minify: 'oxc',
      lib: { entry: 'src/ui/palette.ts', formats: ['es'], fileName: () => 'art.js', cssFileName: 'art' },
    },
  })
  for (const asset of [result].flat().flatMap((r) => r.output)) {
    if (!['art.js', 'art.css'].includes(asset.fileName)) throw new Error(asset.fileName)
    await writeFile(
      join(destination, asset.fileName),
      asset.type === 'chunk' ? asset.code : asset.source,
    )
  }
}
