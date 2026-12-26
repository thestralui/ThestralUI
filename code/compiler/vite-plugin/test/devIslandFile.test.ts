import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { expect, test, vi } from 'vitest'
import { createTestWorkspace } from '../../../../scripts/lib/test-workspace'
import { createViteThestralUILoader } from '../src/loadThestralUI'
import {
  buildIsland,
  createZeroRuntimeController,
  findDevIslandFile,
} from '../src/zeroRuntime'

test('dev island routes resolve only exact filenames produced by the build', () => {
  const bundles = [{ file: '/build/thestralui-islands/profile.js' }]
  expect(findDevIslandFile(bundles, 'profile.js')).toBe(bundles[0].file)
  for (const name of ['other.js', 'profile', 'nested/profile.js', '']) {
    expect(findDevIslandFile(bundles, name)).toBeUndefined()
  }
})

test('island builds reuse the plugin factory with a shared artifact and no nested zero build', async () => {
  const workspace = createTestWorkspace('zero-island-', {
    nodeModules: path.join(import.meta.dirname, '../../../../node_modules'),
  })
  try {
    const root = workspace.root
    const entry = path.join(root, 'profile.js')
    await writeFile(entry, 'globalThis.profileMode = process.env.THESTRALUI_RUNTIME')
    const controller = await createZeroRuntimeController(
      { experimental: { zeroRuntime: true }, outputCSS: './styles.css' },
      root,
      '/'
    )
    if (!controller) throw new Error('expected zero-runtime controller')
    controller.artifact.expectIslands(['profile'])
    const createPlugins = vi.fn(() => ({
      loader: createViteThestralUILoader({}),
      plugins: [
        {
          name: 'test-island-runtime',
          config: () => ({
            define: { 'process.env.THESTRALUI_RUNTIME': JSON.stringify('island') },
          }),
        },
      ],
    }))

    const result = await buildIsland({
      controller,
      createPlugins,
      island: { id: 'profile', module: entry, entry, loader: entry },
      root,
      outDir: path.join(root, 'dist'),
      mode: 'development',
    })
    expect(createPlugins).toHaveBeenCalledExactlyOnceWith({
      experimental: { zeroRuntime: undefined },
      outputCSS: null,
      zeroIslandBuild: { islandId: 'profile', artifact: controller.artifact },
    })
    expect(await readFile(result.file, 'utf8')).toContain('profileMode = "island"')
  } finally {
    await workspace.dispose()
  }
})
