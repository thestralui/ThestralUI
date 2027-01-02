import { chmod, cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { build } from 'esbuild'
import { readCatalog } from './catalog'
import { checkLinks } from './links'
import { renderPages } from './pages'
import { readReferences } from './references'

const site = import.meta.dir
export async function buildSite(output = join(site, 'dist')) {
  const examples = readCatalog()
  const entryPoints = examples.map(({ id }) => ({
    in: 'example:' + id,
    out: 'examples/' + id,
  }))
  const cache = join(site, '.thestralui')
  await mkdir(cache, { recursive: true })
  const stage = await mkdtemp(join(cache, 'site-'))
  try {
    const assets = join(stage, 'assets')
    const [references, bundle] = await Promise.all([
      readReferences(),
      build({
        absWorkingDir: site,
        entryPoints,
        outdir: assets,
        chunkNames: 'shared/[name]-[hash]',
        bundle: true,
        splitting: true,
        minify: true,
        format: 'esm',
        platform: 'browser',
        target: 'es2022',
        jsx: 'automatic',
        define: {
          'process.env.NODE_ENV': '"production"',
          'process.env.THESTRALUI_TARGET': '"web"',
          'process.env': '{}',
          __DEV__: 'false',
        },
        metafile: true,
        plugins: [
          {
            name: 'example-entry',
            setup(builder) {
              builder.onResolve({ filter: /^example:/ }, (args) => ({
                path: args.path.slice(8),
                namespace: 'example',
              }))
              builder.onLoad({ filter: /.*/, namespace: 'example' }, ({ path }) => ({
                contents: `import Example from './examples/${path}.tsx'; import { mount } from './mount.tsx'; mount(Example)`,
                resolveDir: site,
              }))
            },
          },
        ],
      }),
    ])
    const pages = renderPages(examples, references)
    const assetPath = (file: string) => '/' + relative(stage, join(site, file))
    const files = new Set(Object.keys(bundle.metafile.outputs).map(assetPath))
    // esbuild extracts imported CSS. Link it only where the corresponding
    // example runs, including reference pages that embed the example.
    for (const [file, output] of Object.entries(bundle.metafile.outputs)) {
      if (!output.entryPoint || !output.cssBundle) continue
      const script = `src="${assetPath(file)}"`
      const link = `<link rel="stylesheet" href="${assetPath(output.cssBundle)}"/>`
      for (const [path, html] of pages) {
        if (html.includes(script))
          pages.set(path, html.replace('</head>', link + '</head>'))
      }
    }
    for (const name of ['site.css', 'site.js']) {
      await cp(join(site, name), join(assets, name))
      files.add('/assets/' + name)
    }
    const exampleLinks = examples.flatMap(({ id, links }) =>
      links.map((value) => ({ from: '/components/' + id + '/', value }))
    )
    checkLinks(pages, files, exampleLinks)
    for (const [path, html] of pages) {
      const file = join(stage, path, 'index.html')
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, html)
    }
    await chmod(stage, 0o755)
    await rm(output, { recursive: true, force: true })
    await rename(stage, output)
    console.info(
      `Built ${pages.size} static pages (${references.length} references, ${entryPoints.length} live examples) in ${relative(join(site, '../..'), output)}. Internal links verified.`
    )
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

if (import.meta.main) await buildSite()
