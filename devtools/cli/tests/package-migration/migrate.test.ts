import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { migratePackages, migrateSource } from '../../src/package-migration'
import { destination, packageName } from '../../src/package-migration/routes'
import packages from './packages.json'
import usage from './usage.json'

describe('package migration', () => {
  test('the fixtures exercise all 167 former packages', () => {
    expect(new Set(Object.keys(packages).map(packageName)).size).toBe(167)
  })

  test('published names and the previous release notes are covered by migration fixtures', () => {
    const release = (name: string) =>
      JSON.parse(readFileSync(join(import.meta.dirname, 'release', name), 'utf8'))
    const registryName = (name: string) =>
      name.startsWith('@') ? name : '@thestralui/' + name
    const previous = Object.keys(release('releases.json').packages).sort()
    const fixtures = Object.keys(packages).map((route) =>
      registryName(packageName(route))
    )
    expect([...new Set(fixtures)].sort()).toEqual(previous)

    const records = [
      ...release('additions-3.3.3.json'),
      ...release('migrations.json').filter(
        (row: { from: string | null }) => row.from === '3.3.3'
      ),
    ]
    expect(records).toHaveLength(495 + 1663)
    expect(
      records.filter((row) => !fixtures.includes(registryName(row.package)))
    ).toEqual([])
  })

  test('recognizes the retired configuration in the frozen v2 comparison project', () => {
    const fixture = join(import.meta.dirname, 'v2-control')
    const project = JSON.parse(readFileSync(join(fixture, 'package.json'), 'utf8'))
    const lock = JSON.parse(readFileSync(join(fixture, 'package-lock.json'), 'utf8'))
    expect(lock.packages[''].dependencies).toEqual(project.dependencies)
    for (const [name, version] of Object.entries(project.dependencies)) {
      expect(lock.packages['node_modules/' + name].version).toBe(version)
      if (name === 'thestralui') continue
      const input = 'import { getDefaultThestralUIConfig } from "' + name + '"'
      const notices: string[] = []
      expect(migrateSource('config.ts', input, {}, (note) => notices.push(note))).toBe(
        input
      )
      expect(notices.join(' ')).toContain(name)
    }
  })

  const rows = Object.entries(packages).map(([old, target]) => ({
    name: old.replace('@thestralui/', ''),
    old,
    target,
  }))
  test.each(rows)('migrates or diagnoses $name', ({ old, target }) => {
    const notices: string[] = []
    const input = 'import * as before from "' + old + '"'
    const result = migrateSource('app.tsx', input, {}, (n) => notices.push(n))
    expect(result).toBe('import * as before from "' + (target ?? old) + '"')
    expect(notices.length).toBe(target === null ? 1 : 0)
    expect(migrateSource('app.tsx', result)).toBe(result)
  })

  test('preserves unrelated strings, comments, aliases, type-only and dynamic imports', () => {
    const source = `// import '@thestralui/config/v5'
const title = '@thestralui/menu'
import type { ButtonFrameProps as P } from '@thestralui/button'
type Item = import('@thestralui/config/animations-rn').Item
export { options } from '@thestralui/config/v5-subtle'
const Button = require.resolve('@thestralui/glass/native-button')
const load = () => import('@thestralui/config/v5-css')
vi.doUnmock('@thestralui/web/typography')
import '@thestralui/core/reset.css'`
    expect(migrateSource('app.ts', source)).toBe(`// import '@thestralui/config/v5'
const title = '@thestralui/menu'
import type { ButtonFrameProps as P } from 'thestralui/unstyled'
type Item = import('thestralui/animations/rn').Item
export { options } from 'thestralui/presets/v5-subtle'
const Button = require.resolve('thestralui/glass/native-button')
const load = () => import('thestralui/animations/css')
vi.doUnmock('thestralui/styling')
import 'thestralui/reset.css'`)
  })

  test('splits named imports and exports when symbols moved to distinct entries', () => {
    const input = `import { View as V, _withNativeStyle, createThestralUI } from '@thestralui/core';
export type { ResponsiveGrid as GridComponent, ResponsiveGridProps as Grid, XStackProps } from "@thestralui/stacks"
import { fitVisibleItems } from '@thestralui/stacks'
import { isWeb, getPressLabelProps, type ThestralUIBuildOptions } from '@thestralui/core/native'
import { type RNTextProps, type RNViewProps } from '@thestralui/core/reactNativeTypes'
import { NATIVE_BACKING, NATIVE_INPUT_TYPES, type AriaRole, type InputType, type AutoComplete } from '@thestralui/dom'
export { ThemeUpdate, type ThemeUpdateProps, getInlineValuesKey } from '@thestralui/web/theme-update'
import { ControlSymbol, SystemSymbol, type SymbolEffect } from '@thestralui/helpers-thestralui/ControlSymbol'
export { SurfaceCardProps, getSurfaceFill } from '@thestralui/card/surface'
import { SystemPresentation } from '@thestralui/sheet/system-presentation'
import { KeyboardAvoidingView } from '@thestralui/sheet/keyboard-avoiding-view'
import { useAnimatedNumber, createAnimations } from '@thestralui/animations-react-native'
import { defaultConfig, type V5DefaultConfig } from '@thestralui/config/v5-subtle'`
    expect(migrateSource('app.tsx', input))
      .toBe(`import { View as V } from 'thestralui/styling';
import { _withNativeStyle } from 'thestralui/compiled';
import { createThestralUI } from 'thestralui';
export type { ResponsiveGrid as GridComponent } from "thestralui/grid"
export type { ResponsiveGridProps as Grid, XStackProps } from "thestralui/stack"
import { fitVisibleItems } from 'thestralui/stack'
import { isWeb } from 'thestralui/native'
import { getPressLabelProps } from 'thestralui/styling'
import { type ThestralUIBuildOptions } from '@thestralui/compiler/config'
import { type RNTextProps, type RNViewProps } from 'thestralui/styling'
import { NATIVE_BACKING } from '@thestralui/compiler/html/native-backing'
import { NATIVE_INPUT_TYPES } from '@thestralui/core/html'
import { type AriaRole, type InputType, type AutoComplete } from '@thestralui/ui/styling/html/props'
export { ThemeUpdate, type ThemeUpdateProps } from 'thestralui'
export { getInlineValuesKey } from 'thestralui/styling'
import { ControlSymbol } from 'thestralui/unstyled'
import { SystemSymbol, type SymbolEffect } from 'thestralui/glass/native'
export { SurfaceCardProps, getSurfaceFill } from 'thestralui/unstyled'
import { SystemPresentation } from 'thestralui/sheet'
import { KeyboardAvoidingView } from 'thestralui/sheet'
import { useAnimatedNumber } from 'thestralui'
import { createAnimations } from 'thestralui/animations/rn'
import { defaultConfig } from 'thestralui/presets/v5-subtle'
import { type V5DefaultConfig } from 'thestralui/presets/v5'`)
  })

  test('rewrites aliases, require calls and the single augmentation target', () => {
    const source = `export default { alias: { '${usage.oldAlias}': '${usage.oldTarget}' }}
require('${usage.oldRequire}')
declare module '@thestralui/web' { interface TypeOverride {} }`
    expect(migrateSource('vite.config.ts', source))
      .toBe(`export default { alias: { 'thestralui/unstyled': 'thestralui/stack' }}
require('thestralui/styling')
declare module 'thestralui' { interface TypeOverride {} }`)
  })

  test('keeps local names for the theme provider and reports the required router review', () => {
    const warnings: string[] = []
    const input = `import { NextThemeProvider, NextThemeProvider as Alias } from '@thestralui/next-theme'`
    expect(migrateSource('app.ts', input, {}, (n) => warnings.push(n))).toBe(
      `import { ThemeProvider as NextThemeProvider, ThemeProvider as Alias } from 'thestralui/theme-persistence'`
    )
    expect(warnings.join(' ')).toContain('skipNextHead')
  })

  test('calls each native registration at the old side-effect import and avoids name collisions', () => {
    const input = `import '@thestralui/native/setup-one-portal'
import '@thestralui/native/setup-teleport'
import '@thestralui/native/setup-safe-area'
import '@thestralui/native/setup-zeego'
import '@thestralui/native/setup-expo-ui-menu'
import '@thestralui/native/setup-burnt'
import '@thestralui/native/setup-gesture-handler'
const setupBurnt = 'application'
require('@thestralui/native/setup-teleport')`
    const output = migrateSource('entry.ts', input)
    expect(output).toBe(`import { setupOnePortal } from 'thestralui/native'
setupOnePortal()
import { setupTeleport } from 'thestralui/native'
setupTeleport()
import { setupSafeArea } from 'thestralui/native'
setupSafeArea()
import { setupZeego } from 'thestralui/native'
setupZeego()
import { setupExpoUIMenu } from 'thestralui/native'
setupExpoUIMenu()
import { setupBurnt as setupBurntAdapter } from 'thestralui/native'
setupBurntAdapter()
import { setupGestureHandler } from 'thestralui/gesture-handler'
setupGestureHandler()
const setupBurnt = 'application'
require('thestralui/native').setupTeleport()`)
    expect(migrateSource('entry.ts', output)).toBe(output)
  })

  test('splits build-only types from the runtime, including the unchanged root specifier', () => {
    for (const old of [
      'thestralui',
      'thestralui/web',
      'thestralui/native',
      'thestralui/unstyled',
      '@thestralui/core',
      '@thestralui/core/native',
      '@thestralui/web',
      '@thestralui/ui',
    ]) {
      const source = `import type { ThestralUIBuildOptions as Options } from '${old}'`
      expect(migrateSource('build.ts', source)).toBe(
        "import type { ThestralUIBuildOptions as Options } from '@thestralui/compiler/config'"
      )
    }
    expect(
      migrateSource(
        'app.ts',
        "import { View, type ThestralUIBuildOptions } from 'thestralui'"
      )
    ).toBe(
      "import { View } from 'thestralui'\nimport { type ThestralUIBuildOptions } from '@thestralui/compiler/config'"
    )
    expect(
      migrateSource(
        'native.ts',
        "import { setupGestureHandler as register } from '@thestralui/native/setup-gesture-handler'"
      )
    ).toBe("import { setupGestureHandler as register } from 'thestralui/gesture-handler'")
    const gesture =
      'import { type GestureHandlerConfig, getGestureHandlerConfig, setupGestureHandler as register }'
    expect(
      migrateSource(
        'native.ts',
        gesture + " from '@thestralui/native/setup-gesture-handler'"
      )
    ).toBe(gesture + " from 'thestralui/gesture-handler'")
  })

  test('preserves the original unstyled controls and their compound parts', () => {
    for (const [pkg, parts] of [
      ['alert-dialog', 'AlertDialog, AlertDialogContent'],
      ['checkbox', 'Checkbox, CheckboxIndicatorFrame'],
      ['dialog', 'Dialog, DialogContent'],
      ['input', 'Input, TextArea'],
      ['label', 'Label'],
      ['popover', 'Popover, PopoverContent'],
      ['progress', 'Progress, ProgressIndicator'],
      ['select', 'Select, SelectGroupFrame'],
      ['sheet', 'Sheet, SheetContainer'],
      ['slider', 'Slider, SliderThumb'],
      ['tabs', 'Tabs, TabsContent'],
    ]) {
      const before = 'import { ' + parts + " } from '@thestralui/" + pkg + "'"
      expect(migrateSource('controls.tsx', before)).toBe(
        'import { ' + parts + " } from 'thestralui/unstyled'"
      )
    }
  })

  test('keeps behavior-only bindings, type names, namespace color imports and the font factory', () => {
    const source = `import { Select, SelectGroupFrame, useSelectContext as context } from '@thestralui/select'
export type { SliderProps } from '@thestralui/slider'
import { useButton, ButtonFrameProps } from '@thestralui/button'
import normalize, { rgba } from '@thestralui/normalize-css-color'
import { normalizeCSSColor } from '@thestralui/normalize-css-color'
import { createSystemFont } from '@thestralui/create-system-font'`
    expect(migrateSource('controls.ts', source))
      .toBe(`import { Select, SelectGroupFrame, useSelectContext as context } from 'thestralui/unstyled'
export type { SliderProps } from 'thestralui/unstyled'
import { useButton, ButtonFrameProps } from 'thestralui/unstyled'
import normalize, { rgba } from '@thestralui/core/color/normalize'
import { normalizeCSSColor } from 'thestralui/styling'
import { createSystemFont } from '@thestralui/presets/system-font/index'`)
  })

  test('resolves redirected exports and diagnoses removed wildcard paths', () => {
    const input = `import '@thestralui/animation-helpers/propertyNames'
import '@thestralui/react-native-web-lite/Libraries/Utilities/codegenNativeComponent'
import '@thestralui/react-native-web-lite/Libraries/Pressability/Pressability'
import '@thestralui/react-native-web-lite/dist/exports/StyleSheet/preprocess'
import '@thestralui/react-native-web-lite/dist/modules/requestIdleCallback'
import '@thestralui/proxy-worm/empty-react-native-view'`
    const notices: string[] = []
    expect(migrateSource('app.ts', input, {}, (n) => notices.push(n)))
      .toBe(`import '@thestralui/core/motion/propertyNames'
import '@thestralui/web/react-native-compat/codegenNativeComponent'
import '@thestralui/web/react-native-compat/Libraries/Pressability/Pressability'
import '@thestralui/web/rendering/preprocess'
import '@thestralui/react-native-web-lite/dist/modules/requestIdleCallback'
import '@thestralui/proxy-worm/empty-react-native-view'`)
    expect(notices).toEqual([
      'app.ts:5 needs manual migration for @thestralui/react-native-web-lite/dist/modules/requestIdleCallback',
      'app.ts:6 needs manual migration for @thestralui/proxy-worm/empty-react-native-view',
    ])
    for (const [pkg, names] of [
      ['floating', 'useHover, safePolygon'],
      ['native', 'KeyboardControllerState, getWorklets'],
      ['animations-react-native', 'AnimatedView'],
      ['animations-reanimated', 'CreateAnimationsOptions'],
      ['helpers-thestralui/ControlSymbol', 'CloseMark'],
      ['react-native-web-lite', 'requireNativeComponent'],
      ['react-native-web-lite/navigation', 'Host'],
      ['animate-presence', 'Axis, Box'],
      ['roving-focus', 'createRovingFocusGroupScope'],
      ['web/internal-runtime', 'createFrontendHTML'],
    ]) {
      const old = '@thestralui/' + pkg
      const before = 'export { ' + names + ' as oldName } from "' + old + '"'
      const messages: string[] = []
      expect(migrateSource('app.ts', before, {}, (n) => messages.push(n))).toBe(before)
      expect(messages).toEqual([
        'app.ts:1 needs manual migration for ' + old + ' (' + names + ')',
      ])
    }
    for (const source of [
      "import * as API from '@thestralui/core/native'",
      "export * from '@thestralui/core/native'",
      "const API = require('@thestralui/core/native')",
    ]) {
      const messages: string[] = []
      expect(migrateSource('app.ts', source, {}, (n) => messages.push(n))).toBe(source)
      expect(messages).toEqual([
        'app.ts requires a manual split of @thestralui/core/native',
      ])
    }
    const mixed = "import { useFloating, useHover } from '@thestralui/floating'"
    expect(migrateSource('mixed.ts', mixed, {}, (n) => notices.push(n))).toBe(mixed)
    expect(notices.at(-1)).toBe(
      'mixed.ts:1 needs manual migration for @thestralui/floating (useHover)'
    )
  })

  test('maps only the supported React Native compatibility routes', () => {
    for (const path of [
      'without-animated',
      'navigation',
      'Libraries/Pressability/Pressability',
      'Libraries/Pressability/usePressability',
      'Libraries/Utilities/codegenNativeCommands',
      'Libraries/Utilities/codegenNativeComponent',
    ]) {
      const target = destination('@thestralui/react-native-web-lite/' + path)
      expect(target).toBe(
        '@thestralui/web/react-native-compat/' + path.replace('Libraries/Utilities/', '')
      )
    }
    expect(destination('@thestralui/react-native-web-lite/not-a-route')).toBeNull()
  })

  test('never exposes a private component through an application entry', () => {
    for (const [old, name] of Object.entries({
      'native-nav-theme/stack': 'navigation-stack',
      'native-nav-theme/tabs': 'navigation-tabs',
      'native-nav-theme': 'navigation-theme',
      'fast-list': 'fast-list',
      chip: 'chip',
    })) {
      const specifier = '@thestralui/' + old
      expect(destination(specifier)).toBeNull()
      expect(destination(specifier, true)).toBe('@thestralui/private-ui/' + name)
    }
  })

  test('previews without writing, merges dependencies and preserves existing version pins on rerun', () => {
    const root = mkdtempSync(join(tmpdir(), 'migrate-packages-'))
    const app = join(root, 'app.ts')
    const file = join(root, 'package.json')
    try {
      const input = `import '@thestralui/config/settings'
import '@thestralui/config/v6'
import '@thestralui/style-grammar/runtime'
import '@thestralui/button'`
      const manifest = JSON.stringify({
        dependencies: {
          '@thestralui/config': '4.1.0',
          '@thestralui/button': '4.0.0',
          '@thestralui/animations-motion': '4.1.0',
          '@thestralui/style-grammar': '4.1.0',
          thestralui: 'workspace:*',
          unrelated: '^1',
        },
      })
      const web = join(root, 'animation.web.ts')
      const motion = `import { createAnimations as create } from '@thestralui/animations-motion'
import { animations } from '@thestralui/config/v5-motion'
const setupMotion = 'local'
export { create, animations }`
      writeFileSync(web, motion)
      writeFileSync(app, input)
      writeFileSync(file, manifest)
      migratePackages(root)
      expect(readFileSync(app, 'utf8')).toBe(input)
      expect(readFileSync(web, 'utf8')).toBe(motion)
      expect(readFileSync(file, 'utf8')).toBe(manifest)
      migratePackages(root, { write: true })
      const after = readFileSync(file, 'utf8')
      const registered = readFileSync(web, 'utf8')
      expect(registered).toBe(`import * as motionHost from '@thestralui/motion'
import { setupMotion as setupMotionAdapter } from 'thestralui/animations/motion'
setupMotionAdapter(motionHost)
import { createAnimations as create } from 'thestralui/animations/motion'
import { animations } from 'thestralui/animations/motion'
const setupMotion = 'local'
export { create, animations }`)
      const notices: string[] = []
      const shared = migrateSource('app.ts', motion, {}, (message) =>
        notices.push(message)
      )
      expect(shared).not.toContain("from '@thestralui/motion'")
      expect(notices.join(' ')).toContain('setupMotion(motion)')
      expect(JSON.parse(after).dependencies).toEqual({
        '@thestralui/presets': '4.1.0',
        '@thestralui/motion': '4.1.0',
        '@thestralui/core': '4.1.0',
        thestralui: 'workspace:*',
        unrelated: '^1',
      })
      migratePackages(root, { write: true })
      expect(readFileSync(file, 'utf8')).toBe(after)
      expect(readFileSync(web, 'utf8')).toBe(registered)
      const typesOnly = join(root, 'types.ts')
      writeFileSync(
        typesOnly,
        "import type { ThestralUIBuildOptions } from 'thestralui/native'"
      )
      writeFileSync(join(root, 'view.ts'), "import { View } from 'thestralui/styling'")
      migratePackages(root, { write: true })
      expect(readFileSync(typesOnly, 'utf8')).toBe(
        "import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'"
      )
      expect(JSON.parse(readFileSync(file, 'utf8')).dependencies).toEqual({
        ...JSON.parse(after).dependencies,
        '@thestralui/compiler': 'workspace:*',
      })
      writeFileSync(app, input)
      writeFileSync(join(root, 'broken.ts'), "import { from '@thestralui/button'")
      expect(() => migratePackages(root, { write: true })).toThrow('syntax errors')
      expect(readFileSync(app, 'utf8')).toBe(input)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
