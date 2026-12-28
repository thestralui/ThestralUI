import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createBuilder, preview } from 'vite'

const serve = process.argv.includes('--preview')
if (serve && process.send) {
  if (!process.connected) process.exit(0)
  process.once('disconnect', () => process.exit(0))
}

const builder = await createBuilder({
  builder: { sharedConfigBuild: true },
  environments: { ssr: { build: { ssr: 'src/ssr.tsx', outDir: 'dist-ssr' } } },
})

await builder.build(builder.environments.client)
await builder.build(builder.environments.ssr)

if (serve) {
  const { render } = await import(pathToFileURL(resolve('dist-ssr/ssr.mjs')).href)
  const htmlPath = resolve('dist/index.html')
  const html = await readFile(htmlPath, 'utf8')
  const renderedHTML = html.replace(
    '<div id="root"></div>',
    () => `<div id="root">${render()}</div>`
  )
  if (renderedHTML === html) throw new Error('Missing server-rendered canary markup')
  await writeFile(htmlPath, renderedHTML)
  const { root, base, build, preview: previewOptions } = builder.config
  await preview({
    configFile: false,
    root,
    base,
    build: { outDir: build.outDir },
    preview: { ...previewOptions, host: '127.0.0.1' },
  })
  process.send?.('ready')
}
