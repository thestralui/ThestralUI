import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { compile as compileWithNode } from '@tailwindcss/node'

import { thestraluiPlugin } from '@thestralui/vite-plugin/tailwind'
import {
  createTailwindScannerState,
  isThestralUICoreResetCSS,
  TAILWIND_RESOLVED_ID,
  TAILWIND_VIRTUAL_ID,
  updateTailwindForWatchChange,
} from '@thestralui/vite-plugin/internal'

const temporaryRoots: string[] = []
const require = createRequire(import.meta.url)

async function createRoot(version = '4.3.0') {
  const root = await mkdtemp(path.join(os.tmpdir(), 'thestralui-tailwind-'))
  temporaryRoots.push(root)
  await mkdir(path.join(root, 'node_modules'), { recursive: true })
  if (version === '4.3.0') {
    const tailwindPackage = require.resolve('tailwindcss/package.json')
    await symlink(
      path.dirname(tailwindPackage),
      path.join(root, 'node_modules/tailwindcss')
    )
  } else {
    const packageRoot = path.join(root, 'node_modules/tailwindcss')
    await mkdir(packageRoot, { recursive: true })
    await writeFile(
      path.join(packageRoot, 'package.json'),
      JSON.stringify({
        name: 'tailwindcss',
        version,
        exports: { './package.json': './package.json' },
      })
    )
  }
  return root
}

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) => rm(root, { recursive: true })))
})

describe('the official Tailwind scanner state', () => {
  test('builds only current unclaimed candidates without preflight', async () => {
    const root = await createRoot()
    const sourcePath = path.join(root, 'App.tsx')
    await writeFile(sourcePath, '<View className="p-4 columns-2" />')

    const state = createTailwindScannerState()
    await state.configure(root, 0, { tokensParsed: { space: { 4: 16 } } }, () => {})

    expect(state.css).toContain('.columns-2')
    expect(state.candidateCount).toBe(2)
    expect(state.css).not.toMatch(/\.p-4(?:[,{:]|\s)/)
    expect(state.css).not.toContain('box-sizing: border-box;')

    expect(await state.scanSource(sourcePath, '<View className="columns-3" />')).toBe(
      true
    )
    expect(state.css).toContain('.columns-3')
    expect(state.candidateCount).toBe(2)
    expect(state.css).not.toContain('.columns-2')

    expect(await state.removeSource(sourcePath)).toBe(true)
    expect(state.css).not.toContain('.columns-3')

    expect(await state.scanSource(sourcePath, '<View className="columns-2" />')).toBe(
      true
    )
    expect(state.css).toContain('.columns-2')
  })

  test('the host compiler matches the Node adapter for layered utilities', async () => {
    const root = await createRoot()
    const app = path.join(root, 'App.tsx')
    const input = `@layer thestralui, theme, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);`
    const reference = await compileWithNode(input, { base: root, onDependency() {} })
    const dependencies = new Set<string>()
    const state = createTailwindScannerState()
    const utilities = ['columns-2', 'md:columns-3', 'hover:columns-4']
    await writeFile(app, '<div class="' + utilities.join(' ') + '" />')
    await state.configure(root, 0, {}, (file) => dependencies.add(file))
    expect(state.css).toBe(reference.build(utilities))
    for (const stylesheet of ['theme.css', 'utilities.css']) {
      expect(dependencies).toContain(require.resolve('tailwindcss/' + stylesheet))
    }
  })

  test('registers scanner-owned sources and rebuilds them through watch changes', async () => {
    const root = await createRoot()
    const sourcePath = path.join(root, 'scanner-only.html')
    await writeFile(sourcePath, '<div class="columns-2" />')
    const dependencies: string[] = []
    const sourceGlobs: string[] = []
    const state = createTailwindScannerState()

    const configure = () =>
      state.configure(
        root,
        0,
        {},
        (file) => dependencies.push(file),
        (glob) => sourceGlobs.push(glob)
      )

    await configure()

    expect(dependencies).toContain(await realpath(sourcePath))
    expect(sourceGlobs.length).toBeGreaterThan(0)
    expect(state.css).toContain('.columns-2')
    const normalizedSourcePath = await realpath(sourcePath)
    const registeredGlobCount = sourceGlobs.length

    await writeFile(sourcePath, '<div class="columns-3" />')
    expect(
      await updateTailwindForWatchChange(state, sourcePath, 'update', configure)
    ).toBe(true)
    expect(dependencies.filter((file) => file === normalizedSourcePath)).toHaveLength(1)
    expect(sourceGlobs).toHaveLength(registeredGlobCount)
    expect(state.css).toContain('.columns-3')
    expect(state.css).not.toContain('.columns-2')

    await rm(sourcePath)
    expect(
      await updateTailwindForWatchChange(state, sourcePath, 'delete', configure)
    ).toBe(true)
    expect(state.css).not.toContain('.columns-3')
  })

  test('stays off when ThestralUI itself is disabled for the build', async () => {
    const root = await createRoot()
    await writeFile(path.join(root, 'App.tsx'), '<View className="columns-2" />')
    const state = createTailwindScannerState()

    expect(await state.configure(root, 0, null, () => {})).toBe(false)
    expect(state.enabled).toBe(false)
    expect(state.css).toBe('')
  })

  test('reports an actionable host Tailwind version mismatch', async () => {
    const root = await createRoot('4.2.0')
    const state = createTailwindScannerState()

    await expect(state.configure(root, 0, {}, () => {})).rejects.toThrow(
      /requires tailwindcss@4\.3\.0.*4\.2\.0/
    )
  })
})

describe('the Tailwind Vite plugin', () => {
  const plugins = thestraluiPlugin() as any[]
  const plugin = plugins.find((entry) => entry?.name === 'thestralui-tailwind')
  const clientContext = { environment: { name: 'client' }, addWatchFile() {} }

  test('is added after the base ThestralUI compiler plugins', () => {
    const names = plugins.map((entry) => entry?.name)
    expect(names).toContain('thestralui')
    expect(names).toContain('thestralui-compiler')
    expect(names.indexOf('thestralui-tailwind')).toBe(names.length - 1)
  })

  test('preserves plugin order and stylesheet IDs in both published entries', async () => {
    const esm = await import('@thestralui/vite-plugin/tailwind')
    const cjs: typeof esm = require('@thestralui/vite-plugin/tailwind')
    const order = plugins.map(({ name }) => ({ name }))
    for (const entry of [esm, cjs]) {
      expect(entry.thestraluiPlugin()).toMatchObject(order)
      expect(entry.TAILWIND_RESOLVED_ID).toBe(TAILWIND_RESOLVED_ID)
      expect(entry.TAILWIND_VIRTUAL_ID).toBe(TAILWIND_VIRTUAL_ID)
    }
  })

  test('puts runtime-generated ThestralUI CSS in the same layer as extracted CSS', () => {
    expect(plugin.config()).toMatchObject({
      define: {
        'process.env.THESTRALUI_CSS_LAYER': '"thestralui"',
      },
    })
  })

  test('layers the ThestralUI core reset so Tailwind theme and utilities order after it', async () => {
    const resetPath = require.resolve('thestralui/reset.css')
    const reset = await readFile(resetPath, 'utf8')

    expect(isThestralUICoreResetCSS(resetPath)).toBe(true)
    const transformed = await plugin.transform.handler.call(
      clientContext,
      reset,
      resetPath
    )
    expect(transformed.code).toBe(`@layer thestralui {\n${reset}\n}`)
  })

  test('owns the virtual stylesheet id on the client only', () => {
    expect(plugin.resolveId.call(clientContext, TAILWIND_VIRTUAL_ID)).toBe(
      TAILWIND_RESOLVED_ID
    )
    expect(
      plugin.resolveId.call({ environment: { name: 'ssr' } }, TAILWIND_VIRTUAL_ID)
    ).toBeUndefined()
    expect(
      plugin.resolveId.call({ environment: { name: 'ios' } }, TAILWIND_VIRTUAL_ID)
    ).toBeUndefined()
  })
})
