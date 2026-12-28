import { resolve } from 'node:path'
import { generateIslandEntrySource } from '@thestralui/static'
import { build } from 'esbuild'
import { expect, test } from 'vitest'

const root = resolve(process.cwd(), '../../..')

async function bundleIsland(contents: string) {
  // Metro retains all exports from a module. The bridge must stay independent
  // of live CSS generation even without export-level tree shaking.
  const result = await build({
    stdin: { contents, resolveDir: root },
    format: 'esm',
    platform: 'browser',
    bundle: true,
    write: false,
    treeShaking: false,
    tsconfigRaw: {},
    external: ['./config.js', './fixture.js', 'react', 'react/*', 'react-dom'],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.THESTRALUI_TARGET': '"web"',
      'process.env.THESTRALUI_RUNTIME': '"island"',
    },
  })
  return result.outputFiles[0]!.text
}

test('the compiled theme bridge replays layers without shipping the live CSS emitter', async () => {
  const source = generateIslandEntrySource({
    integration: 'test',
    island: {
      id: 'fixture',
      entry: resolve(root, 'entry.js'),
      loader: resolve(root, 'loader.js'),
      module: resolve(root, 'fixture.js'),
    },
    configPath: resolve(root, 'config.js'),
    scriptUrl: '/fixture.js',
    cssHref: '/fixture.css',
  })
  const compiled = await bundleIsland(source)
  expect(compiled).toContain('inlineClassName')
  expect(compiled.includes('tvar_')).toBe(false)

  const live = await bundleIsland(
    "export { ThemeUpdate } from '@thestralui/web/theme-update'"
  )
  expect(live.includes('tvar_')).toBe(true)
})
