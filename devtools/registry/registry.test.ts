import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { copySkins } from './copy'
import { discoverSkins } from './manifests'
import { installItem } from './installer'
// the real A1 vocabulary from style-grammar's committed source (see emit.ts) —
// pure source read so the registry CI job needs no workspace build.
import {
  stateNames,
  stateToSelector,
  stateToModifier,
} from '../../packages/integrations/styling/tailwind/src/states'
import { extractImportSpecifiers, classifyDependencies, packageNameOf } from './deps'
import { reprefixDisplayNames, buildItem, loadSkin, type Skin } from './core'
import { buildRegistry, buildSkinPackageExports, writeRegistryTo } from './emit'
import { deriveStates, type StateTables } from './states-derive'

describe('extractImportSpecifiers', () => {
  test('handles multi-line, bare, from, and dynamic imports', () => {
    const src = `
import {
  styled,
  useButton,
} from 'thestralui'
import './side-effect.css'
export { x } from '../sibling/Thing'
const lazy = () => import('@thestralui/icons')
`
    const specs = extractImportSpecifiers(src).sort()
    expect(specs).toEqual(
      ['../sibling/Thing', './side-effect.css', '@thestralui/icons', 'thestralui'].sort()
    )
  })
})

describe('packageNameOf', () => {
  test('collapses subpaths to the package name', () => {
    expect(packageNameOf('thestralui')).toBe('thestralui')
    expect(packageNameOf('@thestralui/presets')).toBe('@thestralui/presets')
    expect(packageNameOf('@thestralui/presets/v6')).toBe('@thestralui/presets')
    expect(packageNameOf('react-native/Libraries/x')).toBe('react-native')
  })
})

describe('classifyDependencies', () => {
  test('excludes provided peers, dedups, keeps relatives separate', () => {
    const src = `
import { useState } from 'react'
import { View } from 'react-native'
import { styled } from 'thestralui'
import { Sun } from '@thestralui/icons'
import { Helper } from './Helper'
import { Thing } from '../x/Thing'
`
    const { dependencies, relatives } = classifyDependencies(src)
    expect(dependencies).toEqual(['@thestralui/icons', 'thestralui'])
    expect(relatives).toEqual(['../x/Thing', './Helper'])
  })
})

describe('reprefixDisplayNames', () => {
  const src = `styled(Frame, { displayName: 'DemoButtonFrame' })\nstyled(T, { displayName: 'DemoButtonText' })`

  test('strips the canonical prefix for the shipped copy', () => {
    expect(reprefixDisplayNames(src, 'Demo', '')).toBe(
      `styled(Frame, { displayName: 'ButtonFrame' })\nstyled(T, { displayName: 'ButtonText' })`
    )
  })

  test('swaps to a consumer prefix', () => {
    expect(reprefixDisplayNames(src, 'Demo', 'Example')).toBe(
      `styled(Frame, { displayName: 'ExampleButtonFrame' })\nstyled(T, { displayName: 'ExampleButtonText' })`
    )
  })

  test('prepends when canonical prefix is empty', () => {
    const bare = `styled(F, { displayName: 'ButtonFrame' })`
    expect(reprefixDisplayNames(bare, '', 'Site')).toBe(
      `styled(F, { displayName: 'SiteButtonFrame' })`
    )
  })

  test('only touches displayName identity strings, not other code', () => {
    const s = `const name = 'nope'\nstyled(F, { displayName: 'DemoX' })\n// displayName: 'DemoY' in a comment stays? no`
    // the regex matches any `displayName: '...'`, including in comments. skins do not
    // put displayName in comments, so assert the real field flips and `const name` does not.
    const out = reprefixDisplayNames(s, 'Demo', 'Z')
    expect(out).toContain(`displayName: 'ZX'`)
    expect(out).toContain(`const name = 'nope'`)
  })
})

function fakeSkin(base: string, source: string): Skin {
  return {
    base,
    name: base.toLowerCase(),
    file: `${base}.tsx`,
    source,
    manifest: { id: base, source: './' + base + '.skin.tsx', description: 'x' },
  }
}

describe('buildItem', () => {
  test('derives npm deps + cross-skin registryDependencies from imports', () => {
    const src = `
import { styled } from 'thestralui'
import { Sun } from '@thestralui/icons'
import { SelectItem } from './Select'
styled(F, { displayName: 'ComboFrame' })
`
    const item = buildItem(fakeSkin('Combo', src), new Set(['Combo', 'Select']))
    expect(item.name).toBe('combo')
    expect(item.type).toBe('registry:ui')
    expect(item.dependencies).toEqual(['@thestralui/icons', 'thestralui'])
    expect(item.registryDependencies).toEqual(['select'])
    // shipped copy uses neutral identity names
    expect(item.files![0].content).toContain(`displayName: 'ComboFrame'`)
    expect(item.files![0].target).toBe('components/thestralui/Combo.tsx')
  })

  test('throws on a non-skin relative import (would silently drop a file)', () => {
    const src = `import { x } from './localHelper'\nstyled(F, { displayName: 'AFrame' })`
    expect(() => buildItem(fakeSkin('A', src), new Set(['A']))).toThrow(
      /non-skin relative/
    )
    for (const spec of ['../Button', './other/Button']) {
      const foreign = fakeSkin('A', `import { Button } from '${spec}'`)
      expect(() => buildItem(foreign, new Set(['Button']))).toThrow(/non-skin relative/)
    }
  })

  test('surfaces manifest meta (tokens/themes/native/peers)', () => {
    const skin = fakeSkin('B', `styled(F, { displayName: 'BFrame' })`)
    skin.manifest = {
      ...skin.manifest,
      description: 'b',
      tokens: ['background'],
      themes: ['accent'],
      native: ['requires a Portal provider'],
      peerDependencies: ['react-native-safe-area-context'],
      categories: ['controls'],
    }
    const item = buildItem(skin, new Set(['B']))
    expect(item.meta).toEqual({
      native: ['requires a Portal provider'],
      peerDependencies: ['react-native-safe-area-context'],
      tokens: ['background'],
      themes: ['accent'],
    })
    expect(item.categories).toEqual(['controls'])
  })

  test('emits uniform meta.states only when the A1 tables are injected', () => {
    const src = `styled(F, { displayName: 'CFrame', opacity: 'press:0.7', variants: { open: { true: {} } } })`
    // no tables (pre-reassembly): registry unchanged, no states
    expect(buildItem(fakeSkin('C', src), new Set(['C'])).meta).toBeUndefined()
    // tables injected (post-reassembly): uniform canonical state names
    const withStates = buildItem(fakeSkin('C', src), new Set(['C']), TABLES)
    expect(withStates.meta).toEqual({ states: ['open', 'pressed'] })
  })
})

describe('buildSkinPackageExports', () => {
  test('derives kebab-cased web, native, require, and type targets from skin names', () => {
    expect(
      buildSkinPackageExports([fakeSkin('Button', ''), fakeSkin('ToggleGroup', '')])
    ).toEqual({
      './button': {
        types: './types/entries/button.d.ts',
        'thestralui-compiler': {
          import: './dist/esm/entries/button.mjs',
          require: './dist/cjs/entries/button.cjs',
          default: './dist/esm/entries/button.mjs',
        },
        'react-native': './dist/esm/entries/button.native.js',
        browser: './dist/esm/entries/button.mjs',
        module: './dist/esm/entries/button.mjs',
        import: './dist/esm/entries/button.mjs',
        require: './dist/cjs/entries/button.cjs',
        default: './dist/esm/entries/button.mjs',
      },
      './toggle-group': {
        types: './types/entries/toggle-group.d.ts',
        'thestralui-compiler': {
          import: './dist/esm/entries/toggle-group.mjs',
          require: './dist/cjs/entries/toggle-group.cjs',
          default: './dist/esm/entries/toggle-group.mjs',
        },
        'react-native': './dist/esm/entries/toggle-group.native.js',
        browser: './dist/esm/entries/toggle-group.mjs',
        module: './dist/esm/entries/toggle-group.mjs',
        import: './dist/esm/entries/toggle-group.mjs',
        require: './dist/cjs/entries/toggle-group.cjs',
        default: './dist/esm/entries/toggle-group.mjs',
      },
    })
  })
})

// fixture mirroring @thestralui/core/style-grammar's states.ts (injected at reassembly).
// keeping it here proves the derivation without duplicating the canonical table
// into shipped code — the generator passes the real tables.
const TABLES: StateTables = {
  modifiers: {
    pressed: 'press',
    disabled: 'disabled',
    starting: 'enter',
    ending: 'exit',
  },
  allStates: [
    'pressed',
    'disabled',
    'starting',
    'ending',
    'open',
    'checked',
    'highlighted',
    'invalid',
    'selected',
  ],
  selectors: {
    open: '[data-state="open"]',
    checked: '[data-state="checked"]',
    highlighted: '[data-highlighted]',
    invalid: '[aria-invalid="true"]',
    selected: '[data-state="active"]',
  },
}

describe('deriveStates', () => {
  test('runtime tier: press clause + variants.disabled, ignores hover (not in the eight)', () => {
    // a Button-shaped skin: press modifier + disabled authored as a variant
    const src = `styled(Frame, {
  backgroundColor: 'background hover:background-hover',
  opacity: 'press:0.7',
  variants: {
    size: sizes,
    disabled: { true: { opacity: 0.35 } },
  },
})`
    expect(deriveStates(src, TABLES)).toEqual(['disabled', 'pressed'])
  })

  test('lifecycle modifiers map to starting/ending, not enter/exit', () => {
    const src = `styled(F, { opacity: 'enter:0 exit:0' })`
    expect(deriveStates(src, TABLES)).toEqual(['ending', 'starting'])
  })

  test('component-tier authored as a canonical-named variant', () => {
    const src = `styled(F, { variants: { open: { true: { y: 0 } } } })`
    expect(deriveStates(src, TABLES)).toEqual(['open'])
  })

  test('component-tier authored as a raw web attribute selector', () => {
    const src = `styled(F, { '[data-state="checked"]': { backgroundColor: 'color' } })`
    expect(deriveStates(src, TABLES)).toEqual(['checked'])
  })

  test('ninth `selected` state (Select/RadioGroup) via variant and via data-state=active', () => {
    // component-tier `selected` — no pseudo-prop; derives from the canonical
    // variant key and from the raw [data-state="active"] selector.
    expect(
      deriveStates(`styled(F, { variants: { selected: { true: {} } } })`, TABLES)
    ).toEqual(['selected'])
    expect(
      deriveStates(`styled(F, { '[data-state="active"]': { opacity: 1 } })`, TABLES)
    ).toEqual(['selected'])
  })

  test('does not match a state word inside a comment or string', () => {
    const src = `// open the sheet\nconst label = 'checked out'\nstyled(F, {})`
    expect(deriveStates(src, TABLES)).toEqual([])
  })
})

// the reassembly join: the generator now feeds the REAL @thestralui/core/style-grammar
// vocabulary (not the fixture above) into deriveStates + buildItem, so these
// tests run against the real tables and the real skin sources. they prove the
// A1 wiring is live end to end — table shapes match what deriveStates expects,
// derivation matches the three authoring tiers on the real skins, and every
// emitted state joins back to a Tailwind modifier.
const REAL_TABLES: StateTables = {
  modifiers: stateToModifier,
  allStates: stateNames,
  selectors: stateToSelector,
}

describe('A1 reassembly join (real style-grammar tables + real skins)', () => {
  test('the injected table shapes match what deriveStates consumes', () => {
    // guards the exact failure the reassembly could reintroduce: a states.ts
    // export renamed/reshaped so the generator silently derives nothing.
    expect(stateToModifier.pressed).toBe('press')
    expect(stateNames).toContain('open')
    expect(stateToSelector.selected).toBe('[data-state="active"]')
  })

  test('source-scanned tiers derive from the real Button + Sheet skin source', async () => {
    const button = await loadSkin('Button')
    // tier 1 flat modifier (press:) + tier 2 canonical variant (disabled)
    expect(deriveStates(button.source, REAL_TABLES)).toEqual(['disabled', 'pressed'])

    const sheet = await loadSkin('Sheet')
    // tier 2 canonical `open` variant — the blessed component-tier form
    expect(deriveStates(sheet.source, REAL_TABLES)).toEqual(['open'])
  })

  test('buildRegistry emits uniform canonical meta.states across the real skins', async () => {
    const { registry, skins } = await buildRegistry()
    const byName = Object.fromEntries(registry.items.map((item) => [item.name, item]))
    expect(byName.button.registryDependencies).toContain('usecontrolsize')
    expect(byName.listitem.registryDependencies).toContain('usecontrolsize')
    expect(byName.checkbox.registryDependencies).toContain('compacttarget')
    expect(byName.switch.registryDependencies).toContain('compacttarget')
    expect(byName.usecontrolsize.type).toBe('registry:hook')
    expect(byName.compacttarget.type).toBe('registry:lib')
    const subpaths = buildSkinPackageExports(skins)
    expect(subpaths['./use-control-size']).toBeUndefined()
    expect(subpaths['./compact-target']).toBeUndefined()
    expect(subpaths['./facets']).toBeDefined()
    const states = Object.fromEntries(registry.items.map((i) => [i.name, i.meta?.states]))
    // source-scanned + extraStates-merged, all canonical A1 names
    expect(states.button).toEqual(['disabled', 'pressed'])
    expect(states.sheet).toEqual(['open'])
    // extraStates escape hatch: on-state via activeStyle -> checked
    expect(states.togglegroup).toEqual(['checked', 'disabled', 'pressed'])
    // extraStates: v2-compat `active` selection prop -> selected
    expect(states.listitem).toEqual(['disabled', 'pressed', 'selected'])

    // the join: every state any item emits resolves to a Tailwind modifier.
    for (const item of registry.items) {
      const states = item.meta?.states ?? []
      if (!Array.isArray(states))
        throw new TypeError('Expected an array of registry states')
      for (const state of states) {
        expect(stateToModifier[state], `${item.name} state ${state}`).toBeTruthy()
      }
    }
  })
})

describe('registry copies', () => {
  test('discovers nested manifests and rejects duplicate ids', async () => {
    const root = mkdtempSync(join(tmpdir(), 'registry-manifests-'))
    try {
      const folder = join(root, 'forms', 'combo')
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, 'combo.skin.tsx'), 'export const Combo = 1')
      writeFileSync(join(folder, 'combo.parts.tsx'), 'throw Error("not a manifest")')
      writeFileSync(
        join(folder, 'combo.manifest.ts'),
        "export const manifest = { id: 'Combo', source: './combo.skin.tsx', description: 'Select an option' }"
      )
      expect((await discoverSkins(root)).map(({ name }) => name)).toEqual(['combo'])
      writeFileSync(
        join(folder, 'duplicate.manifest.ts'),
        "export const manifest = { id: 'combo', source: './duplicate.skin.tsx', description: 'Duplicate' }"
      )
      await expect(discoverSkins(root)).rejects.toThrow(/Duplicate registry item/)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  test('rejects unpublished and non-literal imports', () => {
    const root = mkdtempSync(join(tmpdir(), 'registry-imports-'))
    try {
      const entry = { ...fakeSkin('Combo', ''), file: join(root, 'combo.skin.tsx') }
      for (const source of [
        "export * from '../private'",
        "import type { T } from 'thestralui/private'",
        "const helper = require('./unlisted')",
        "const load = () => import('workspace:private')",
      ]) {
        writeFileSync(entry.file, source)
        expect(() => copySkins([entry])).toThrow(/No public registry import/)
      }
      expect(() => extractImportSpecifiers('import(path)')).toThrow(/Non-literal/)
      expect(() => extractImportSpecifiers('require(path)')).toThrow(/Non-literal/)
      expect(
        extractImportSpecifiers(
          "// import 'ignored'\nexport type T = import('react').ReactNode"
        )
      ).toEqual(['react'])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  test('installs all 22 skins and their support files without workspace aliases', async () => {
    const { registry, skins } = await buildRegistry()
    const root = mkdtempSync(join(tmpdir(), 'registry-install-'))
    try {
      const registryDir = join(root, 'registry')
      writeRegistryTo(registryDir, registry)
      const publicSkins = skins.filter(({ file }) => file.endsWith('.tsx'))
      expect(publicSkins).toHaveLength(22)
      const appDir = join(root, 'empty-app')
      const result = installItem({ registryDir, name: '--all', appDir })
      expect(result.items.sort()).toEqual(skins.map(({ name }) => name).sort())
      expect(result.files).toHaveLength(24)
      const files = new Set(result.files.map((file) => basename(file)))
      for (const file of result.files) {
        const copy = readFileSync(file, 'utf8')
        for (const spec of extractImportSpecifiers(copy)) {
          if (spec.startsWith('.')) {
            expect(files.has(spec.slice(2) + '.tsx'), spec).toBe(true)
          } else {
            expect(spec).toMatch(/^(react$|thestralui\/|@thestralui\/)/)
          }
        }
      }
      const source = (base: string) =>
        readFileSync(join(appDir, 'components/thestralui', base + '.tsx'), 'utf8')
      expect(source('AlertDialog')).toContain("from './Dialog'")
      expect(source('Surface')).toContain("from './facets'")
      expect(source('Button')).toContain("from 'thestralui/unstyled'")
      expect(source('Select')).toContain('const controlTextSize =')
      expect(source('Select')).not.toContain('/controlTextSize')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
