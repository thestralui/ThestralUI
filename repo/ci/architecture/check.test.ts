import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkPolicyRoot, inspect } from './check'
import ciRoot from './ci-root.json'
import usage from '../../../devtools/cli/tests/package-migration/usage.json'

function auditCounts(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'ring-check-'))
  try {
    const inputs = {
      'package.json': JSON.stringify({ workspaces: ['packages/**', 'devtools/**'] }),
      ...files,
    }
    for (const [path, source] of Object.entries(inputs)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), source)
    }
    return inspect(root, Object.keys(inputs))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

function audit(files: Record<string, string>) {
  return Object.keys(auditCounts(files)).join('\n')
}

// The ratchet is now fixed at zero. Reinspect actual source after every edit.
// Even a stale baseline left in an old checkout must never suppress a finding.
test('a ratchet reports new, stale and repeated violations independently', () => {
  const file = 'devtools/sample/src/library.js'
  const first = file + ' | import-call | main'
  const second = file + ' | import-call | process.on'
  const scan = (code: string) =>
    auditCounts({
      'devtools/sample/package.json': '{"name":"sample"}',
      'repo/ci/architecture/baseline.json': JSON.stringify({ [first]: 2, [second]: 1 }),
      [file]: code,
    })
  expect(scan('main()')).toEqual({ [first]: 1 })
  expect(scan('main(); main(); process.on("exit", main)')).toEqual({
    [first]: 2,
    [second]: 1,
  })
  expect(scan('process.on("exit", main)')).toEqual({ [second]: 1 })
  expect(scan('export function main() {}')).toEqual({})
})

test('the CI Engine policy lives at root alongside separate repository tooling', () => {
  const files = [...ciRoot, '.github/CODEOWNERS', 'repo/ci/architecture/check.ts']
  expect(checkPolicyRoot(files)).toEqual([])
  for (const file of [
    'ci/cie.toml',
    'ci/probes/run.ts',
    'ci/baselines/architecture.json',
  ]) {
    const moved = files.map((path) => (path === file ? 'repo/' + path : path))
    expect(checkPolicyRoot(moved)).toEqual([
      'CI Engine policy file must remain at ' + file,
    ])
  }
})

test('only a declared executable may dispatch its own main under the direct execution guard', () => {
  const script = 'if (require.main === module) main()\nfunction main() {}'
  const results = audit({
    'devtools/sample/package.json': JSON.stringify({
      name: 'example',
      bin: { example: './run.js' },
    }),
    'devtools/sample/run.js': script + '\nmain()\nprocess.on("exit", main)',
    'devtools/sample/src/library.js': script,
  })
  expect(results).toContain('library.js | import-call | main')
  expect(results).toContain('run.js | import-call | main')
  expect(results).toContain('run.js | import-call | process.on')
  expect(
    audit({
      'devtools/sample/package.json': '{"name":"example","bin":"run.js"}',
      'devtools/sample/run.js': script,
      'devtools/sample/src/index.ts': 'export {}',
    })
  ).toBe('')
})

test('manifest and source rules cover type edges, require, host reads, pure models and internal UI layers', () => {
  const results = audit({
    'packages/platforms/web/package.json': '{"name":"@thestralui/web"}',
    'packages/platforms/web/src/index.ts': "export {render} from 'react-dom'",
    'packages/ui/package.json':
      '{"name":"@thestralui/ui","thestralui":{"ring":"thestralui"},"peerDependencies":{"react-native":"*"}}',
    'packages/ui/src/components/button.ts':
      "export function mount() { return globalThis['document'] }",
    'packages/ui/src/components/button.model.ts':
      "import type {ElementType} from 'react'",
    'packages/ui/src/hooks/usePress.ts':
      "import type {Button} from '../components/button'; require('@thestralui/web/rendering')",
    'packages/ui/src/runtime/local.ts':
      'export function read(window: string) { return window.length }',
    'packages/ui/types/index.d.ts': "export type X = import('react-dom').Root",
  })
  expect(results).toContain('manifest-ring | expected thestralui.ring = ui')
  expect(results).toContain('manifest-ring | expected thestralui.ring = platforms/web')
  expect(results).toContain('manifest | peerDependencies react-native')
  expect(results).toContain('ui-direction | packages/ui/src/components/button.ts')
  expect(results).toContain('button.ts | host-global | globalThis')
  expect(results).toContain('button.model.ts | dependency | react')
  expect(results).toContain('ring | @thestralui/web/rendering → platforms/web')
  expect(results).toContain('types/index.d.ts | dependency | react-dom')
  expect(results).not.toContain('local.ts')
  expect(results).not.toContain('web/src/index.ts')
})

test('conditional exports constrain the whole native graph including shared helpers and compiler entries', () => {
  const dir = 'packages/integrations/motion/reanimated/'
  const files = {
    [dir + 'package.json']: JSON.stringify({
      name: '@thestralui/reanimated',
      thestralui: { ring: 'integrations/motion/reanimated' },
      exports: {
        '.': {
          'thestralui-compiler': './src/compiler.ts',
          'react-native': './src/native.ts',
          default: './src/index.ts',
        },
      },
    }),
    [dir + 'src/index.ts']: 'export const driver = null',
    [dir + 'src/compiler.ts']: 'export const metadata = {}',
    [dir + 'src/native.ts']: "export * from './helper'",
    [dir + 'src/helper.ts']: "export {Animated} from 'react-native'",
  }
  expect(audit(files)).toBe('')
  expect(
    audit({ ...files, [dir + 'src/compiler.ts']: "export * from './helper'" })
  ).toContain('helper.ts | dependency | react-native')
})

test('portable declaration compilation and contracts reject ambient and runtime dependencies', () => {
  const results = audit({
    'packages/contracts/package.json': '{"name":"@thestralui/contracts"}',
    'packages/contracts/src/index.ts':
      "import {useState} from 'react'; export const x = useState(0)",
    'packages/contracts/types/index.d.ts':
      'export interface Bad { host: HTMLDivElement }',
    'packages/core/package.json': '{"name":"@thestralui/core"}',
    'packages/core/src/index.ts':
      'const cache = new Map(); export function rule() { return cache }',
    'packages/core/types/index.d.ts': 'export type Rule = (x: number) => number',
  })
  expect(results).toContain('contracts-runtime | react')
  expect(results).toContain("declarations | Cannot find name 'HTMLDivElement'")
  expect(results).toContain('core-state | cache')
  expect(results).not.toContain('core/types/')
})

test('legacy imports, augmentations and bundler aliases are guarded beyond library source', () => {
  const { oldAlias, oldTarget, oldRequire, oldAugmentation } = usage
  const results = audit({
    'packages/ui/package.json': '{"name":"@thestralui/ui"}',
    'packages/ui/src/index.ts': 'export type A = string',
    'apps/docs/vite.config.ts': `export default { resolve: { alias: { '${oldAlias}': '${oldTarget}' } } }`,
    'tests/consumer/index.ts': `require('${oldRequire}'); declare module '${oldAugmentation}' {}`,
  })
  expect(results).toContain('legacy-alias | ' + oldAlias)
  expect(results).toContain('legacy-alias | ' + oldTarget)
  expect(results).toContain('legacy | ' + oldRequire)
  expect(results).toContain('legacy-augmentation | ' + oldAugmentation)
})

test('import-time writes, Expo view bodies, native headers and build dependencies are checked', () => {
  const dir = 'packages/integrations/system-ui/expo-modules/'
  const results = audit({
    [dir + 'package.json']: '{"name":"@thestralui/expo-modules"}',
    [dir + 'src/index.ts']:
      'globalThis.ready = true; export function attach() { document.addEventListener("load", start) }',
    [dir + 'ios/ButtonView.swift']: 'import ExpoModulesCore',
    [dir + 'ios/ButtonModule.swift']: 'import ExpoModulesCore',
    [dir + 'cpp/Bridge.hpp']: '#include <jsi/jsi.h>',
    [dir + 'android/build.gradle']: "implementation 'unknown.vendor:driver:1.0'",
    [dir + 'ios/Module.podspec']: "s.dependency 'NitroModules'",
  })
  expect(results).toContain('import-write | globalThis.ready')
  expect(results).not.toContain('addEventListener')
  expect(results).toContain('ButtonView.swift | expo-view-body')
  expect(results).not.toContain('ButtonModule.swift')
  expect(results).toContain('native-dependency | jsi/jsi.h')
  expect(results).toContain('unknown-native-dependency | unknown.vendor:driver:1.0')
  expect(results).toContain('native-dependency | NitroModules')
})

test('generator and bundler dependencies stay in their designated tools', () => {
  const files = {
    'devtools/bundlers/vite/package.json':
      '{"name":"@thestralui/vite-plugin","peerDependencies":{"vite":"*"}}',
    'devtools/bundlers/vite/src/plugin.ts':
      "import type {Plugin} from 'vite'; export {Scanner} from '@tailwindcss/oxide'; import sheet from 'tailwindcss/theme.css'",
    'repo/build/content/tailwind-scales.ts':
      "import colors from 'tailwindcss/colors'; import {convert} from '@csstools/color-helpers'",
    'repo/build/types/generate.ts':
      "import type {Properties} from 'csstype'; import type {SFSymbol} from 'sf-symbols-typescript'",
  }
  expect(audit(files)).toBe('')
  const results = audit({
    ...files,
    'devtools/compiler/package.json':
      '{"name":"@thestralui/compiler","dependencies":{"vite":"*"}}',
    'devtools/compiler/src/plugin.ts': files['devtools/bundlers/vite/src/plugin.ts'],
    'repo/build/other.ts':
      files['repo/build/content/tailwind-scales.ts'] +
      ';' +
      files['repo/build/types/generate.ts'],
    'devtools/bundlers/vite/src/colors.ts':
      "const colors = require('tailwindcss/colors')",
  })
  expect(results).toContain('compiler/package.json | manifest | dependencies vite')
  for (const dep of ['vite', '@tailwindcss/oxide', 'tailwindcss/theme.css'])
    expect(results).toContain('compiler/src/plugin.ts | tool-input | ' + dep)
  for (const dep of [
    'tailwindcss/colors',
    '@csstools/color-helpers',
    'csstype',
    'sf-symbols-typescript',
  ])
    expect(results).toContain('other.ts | tool-input | ' + dep)
  expect(results).toContain('colors.ts | tool-input | tailwindcss/colors')
})

test('compiler core can only reach portable modules and the compiler cannot call the CLI', () => {
  const results = audit({
    'devtools/cli/package.json': '{"name":"@thestralui/cli"}',
    'devtools/cli/src/index.ts': 'export const run = () => {}',
    'devtools/compiler/package.json':
      '{"name":"@thestralui/compiler","dependencies":{"@thestralui/cli":"*"}}',
    'devtools/compiler/src/core/index.ts': "export * from './graph'",
    'devtools/compiler/src/core/graph.ts':
      "export type { Hash } from '../node/hash'; import 'node:fs'",
    'devtools/compiler/src/node/hash.ts':
      "export type Hash = string; import '@thestralui/cli'",
  })
  expect(results).toContain('graph.ts | compiler-portability | node:fs')
  expect(results).toContain('graph.ts | compiler-portability | ../node/hash')
  expect(results).toContain('hash.ts | compiler-direction | @thestralui/cli')
  expect(results).toContain('package.json | compiler-direction | @thestralui/cli')
  expect(results).not.toContain('index.ts | compiler-portability')
})

const transition = {
  'packages/ui/package.json': '{"name":"@thestralui/ui","thestralui":{"ring":"ui"}}',
  'packages/ui/src/index.ts': 'export function render() {}',
  'packages/core/src/rule.ts': 'export type Value = string | number',
  'packages/contracts/src/rendering/host.ts':
    "import type { Value } from '../../../core/src/rule'; export interface Host { read(): Value }",
}

test('the authored contracts are type only before they acquire a package manifest', () => {
  expect(audit(transition)).toBe('')
  const results = audit({
    ...transition,
    'packages/contracts/src/rendering/view.ts':
      "import {useState} from 'react'; export const useView = useState; export enum Kind {View}",
    'packages/contracts/src/input/pointer.ts':
      "export type Event = import('react-native').GestureResponderEvent",
    'packages/contracts/src/input/browser.ts': 'export type Browser = HTMLAnchorElement',
  })
  expect(results).toContain('view.ts | contracts-runtime | react')
  expect(results).toContain('view.ts | contracts-runtime | EnumDeclaration')
  expect(results).toContain('pointer.ts | dependency | react-native')
  expect(results).toContain(
    "browser.d.ts | declarations | Cannot find name 'HTMLAnchorElement'"
  )
  expect(results).not.toContain('host.ts |')
})

test('React types cannot smuggle ambient browser interfaces into the emitted API', () => {
  const results = audit({
    ...transition,
    'node_modules/@types/react/index.d.ts':
      '/// <reference path="./global.d.ts" />\nexport type ReactNode = string',
    'node_modules/@types/react/global.d.ts': 'interface HTMLInputElement {}',
    'packages/contracts/src/rendering/view.ts':
      "import type {ReactNode} from 'react'; export type View = () => ReactNode",
    'packages/contracts/src/rendering/field.ts': 'export type Field = HTMLInputElement',
  })
  expect(results).toContain('field.d.ts | declarations | DOM type HTMLInputElement')
  expect(results).not.toContain('view.')
})

test('built-in adapters respect platform boundaries and narrow host exceptions before publication', () => {
  const web = 'packages/platforms/web/src/'
  const native = 'packages/platforms/native/src/'
  const pressability = 'react-native/Libraries/Pressability/usePressability'
  const results = audit({
    ...transition,
    [web + 'rendering/view.ts']:
      "import type {Host} from '../../../../contracts/src/rendering/host'; export {createPortal} from 'react-dom'",
    [web + 'rendering/document/base-rewrite.ts']:
      "export function load() { return import('parse5') }",
    [web + 'server/node/request-store.ts']:
      "export {AsyncLocalStorage} from 'node:async_hooks'",
    [native + 'input/pressability.ts']: `export {default} from '${pressability}'`,
    [native + 'styling/color.ts']:
      "export {default} from '@react-native/normalize-colors'",
    [native + 'rendering/view.ts']: "export {View} from 'react-native'",
    [native + 'wrong.ts']:
      `export {default} from '${pressability}'; require('react-dom'); import type {Host} from '../../web/src/rendering/view'`,
    [web + 'wrong.ts']:
      "import {parse} from 'parse5'; export * from 'node:async_hooks'; require('react-native'); require('../../../ui/src/index')",
  })
  expect(results).toContain('wrong.ts | dependency | ' + pressability)
  expect(results).toContain('wrong.ts | dependency | react-dom')
  expect(results).toContain('wrong.ts | dependency | react-native')
  expect(results).toContain('wrong.ts | dependency | parse5')
  expect(results).toContain('wrong.ts | dependency | node:async_hooks')
  expect(results).toContain(
    'wrong.ts | ring | ../../web/src/rendering/view → platforms/web'
  )
  expect(results).toContain('wrong.ts | ring | ../../../ui/src/index → ui')
  expect(results.split('\n').every((line) => line.includes('wrong.ts |'))).toBe(true)
})

test('each unmanifested integration owns exactly its own peer including types and declarations', () => {
  const dir = 'packages/integrations/system-ui/'
  const results = audit({
    ...transition,
    [dir + 'burnt/src/index.ts']: "export {toast} from 'burnt'; export * from './local'",
    [dir + 'burnt/src/local.ts']: "import type {Toast} from 'burnt'",
    [dir + 'burnt/src/other.ts']:
      "require('@expo/ui/swift-ui'); export * from '../../zeego/src/index'",
    [dir + 'burnt/types/index.d.ts']: "export type View = import('expo-blur').BlurView",
    [dir + 'zeego/src/index.ts']: "export * from 'zeego/dropdown-menu'",
    [dir + 'zeego/src/ui.ts']: "require('../../../../ui/src/index')",
    [dir + 'burnt/src/host.ts']:
      "import type {Host} from '../../../../platforms/native/src/rendering/host'",
    'packages/integrations/input/burnt/src/index.ts': "require('burnt')",
  })
  expect(results).toContain('other.ts | dependency | @expo/ui/swift-ui')
  expect(results).toContain(
    'other.ts | ring | ../../zeego/src/index → integrations/system-ui/zeego'
  )
  expect(results).toContain('index.d.ts | dependency | expo-blur')
  expect(results).toContain('ui.ts | ring | ../../../../ui/src/index → ui')
  expect(results).toContain(
    'host.ts | ring | ../../../../platforms/native/src/rendering/host → platforms/native'
  )
  expect(results).toContain('input/burnt | unclassified')
  expect(results).not.toContain('system-ui/burnt/src/index.ts |')
  expect(results).not.toContain('local.ts |')
  expect(results).not.toContain('zeego/src/index.ts |')
})

test('a web entry cannot reuse a native-only integration helper or explicitly import its native twin', () => {
  const dir = 'packages/integrations/rendering/legend-list/src/'
  const files = {
    ...transition,
    [dir + 'index.native.ts']: "export * from './adapter'",
    [dir + 'adapter.ts']: "export {View} from 'react-native'",
    [dir + 'browser.native.ts']: "export {Text} from 'react-native'",
    [dir + 'index.ts']: "export {LegendList} from '@legendapp/list/react'",
  }
  expect(audit(files)).toBe('')
  const results = audit({
    ...files,
    [dir + 'index.ts']: "export * from './adapter'; require('./browser.native')",
  })
  expect(results).toContain('adapter.ts | dependency | react-native')
  expect(results).toContain('browser.native.ts | dependency | react-native')
})

test('native inputs follow the integration inventory before the package switch', () => {
  const dir = 'packages/integrations/system-ui/expo-modules/'
  const results = audit({
    ...transition,
    [dir + 'ios/Widget.swift']: 'import ExpoModulesCore',
    [dir + 'ios/WidgetShell.swift']: 'import ExpoModulesCore',
    [dir + 'android/Widget.kt']: 'import androidx.lifecycle.Lifecycle',
    [dir + 'cpp/CMakeLists.txt']: 'find_package(fbjni REQUIRED)',
    [dir + 'ios/Widget.podspec']: "s.dependency 'ExpoModulesCore'",
    [dir + 'plugin/typography.cjs']: "const expo = require('expo/config-plugins')",
    'packages/integrations/styling/nitro-style-engine/android/library.cmake':
      'find_package(react-native-nitro-modules REQUIRED)\nfind_package(Unknown REQUIRED)',
  })
  expect(results).toContain('Widget.swift | expo-view-body | ExpoModulesCore')
  expect(results).toContain('CMakeLists.txt | native-dependency | fbjni')
  expect(results).toContain('library.cmake | unknown-native-dependency | Unknown')
  expect(results.split('\n')).toHaveLength(3)
})

const pendingUI = {
  'devtools/consumer/package.json': '{"name":"consumer"}',
  'devtools/consumer/src/index.ts': 'export const version = 1',
  'packages/ui/src/styling/state.ts': 'export type State = { active: boolean }',
  'packages/ui/src/hooks/state.ts':
    "export type {State} from '../styling/state'; export {useState} from 'react'",
}

test('authored UI and fresh declarations respect ring and layer direction before publication', () => {
  expect(audit(pendingUI)).toBe('')
  expect(
    audit({
      ...pendingUI,
      'packages/contracts/src/styling/slot.ts': 'export interface Slot { id: string }',
      'packages/ui/src/runtime/mount.d.ts':
        "export type {Slot} from '../../../contracts/src/styling/slot'",
    })
  ).toBe('')
  const results = audit({
    ...pendingUI,
    'packages/platforms/web/src/input/press.ts': 'export const press = () => {}',
    'packages/ui/src/runtime/state.ts': "export type {State} from '../hooks/state'",
    'packages/ui/src/hooks/press.ts':
      "const host = require('../../../platforms/web/src/input/press'); export type Event = import('react-native').NativeEvent",
    'packages/ui/src/behaviors/focus/model.ts': "import('react-dom')",
    'packages/ui/src/behaviors/focus/order.model.ts':
      "import type {State} from '../../styling/state'",
    'packages/ui/src/hooks/press.native.ts': "export * from './press'",
    'packages/ui/src/hooks/index.ts': "export type {State} from './state'",
    'packages/ui/src/runtime/fetch.ts': "import type {State} from '../hooks'",
    'packages/ui/src/hooks/press.web.ts':
      "'use client'; import press from './press'; export default press",
    'packages/ui/types/styling/props.d.ts':
      "export type Props = import('../components/button').ButtonProps",
  })
  expect(results).toContain(
    'runtime/state.ts | ui-direction | packages/ui/src/hooks/state'
  )
  expect(results).toContain(
    'runtime/state.d.ts | ui-direction | packages/ui/src/hooks/state'
  )
  expect(results).toContain(
    'press.ts | ring | ../../../platforms/web/src/input/press → platforms/web'
  )
  expect(results).toContain('press.d.ts | dependency | react-native')
  expect(results).toContain('model.ts | dependency | react-dom')
  expect(results).toContain('order.model.ts | model | packages/ui/src/styling/state')
  expect(results).toContain('press.native.ts | ui-forwarder')
  expect(results).toContain('press.web.ts | ui-forwarder')
  expect(results).toContain('runtime/fetch.ts | ui-direction | packages/ui/src/hooks')
  expect(results).toContain(
    'props.d.ts | ui-direction | packages/ui/types/components/button'
  )
})

test('UI host checks distinguish lexical names from browser reads and module effects', () => {
  const results = audit({
    ...pendingUI,
    'packages/ui/src/hooks/handles.d.ts':
      "export type {Image} from './types'; export type Picture = typeof import('./types').Image",
    'packages/ui/src/hooks/types.d.ts': 'export declare class Image { label: string }',
    'packages/ui/src/hooks/local.ts':
      'export function read(window: {document: string}, screen: string) { return window.document + screen }',
    'packages/ui/src/hooks/host.ts':
      "export function read() { return [globalThis['navigator'], window, self, new ResizeObserver(handler), CSS.supports('grid'), new Image(), { document }] }",
    'packages/ui/src/styling/theme.ts': 'const unsubscribe = store.subscribe(listener)',
  })
  expect(results).not.toContain('local.ts |')
  expect(results).not.toContain('handles.d.ts |')
  for (const name of [
    "globalThis['navigator']",
    'window',
    'self',
    'ResizeObserver',
    'CSS',
    'Image',
    'document',
  ])
    expect(results).toContain('host.ts | host-global | ' + name)
  expect(results).toContain('theme.ts | import-call | store.subscribe')
})

test('only the versioned runtime can reach the shared realm slot', () => {
  const slot =
    "const key = Symbol.for('thestralui.runtime'); export function read(){ return (globalThis as any)[key] }"
  const runtime = 'packages/ui/src/runtime/runtime.ts'
  expect(audit({ ...pendingUI, [runtime]: slot })).toBe('')
  expect(
    audit({
      ...pendingUI,
      [runtime]: "const Symbol = {for: () => 'document'}; " + slot,
    })
  ).toContain('runtime/runtime.ts | host-global')
  const results = audit({
    ...pendingUI,
    [runtime]:
      slot +
      '; function bad(key: string) { return globalThis[key] }; function other() { return globalThis.document }',
    'packages/ui/src/hooks/runtime.ts': slot,
  })
  expect(results).toContain('runtime/runtime.ts | host-global | globalThis[key]')
  expect(results).toContain('runtime/runtime.ts | host-global | globalThis.document')
  expect(results).toContain('hooks/runtime.ts | host-global | globalThis')
  expect(
    audit({
      ...pendingUI,
      [runtime]: slot.replace('thestralui.runtime', 'thestralui.other'),
    })
  ).toContain('runtime/runtime.ts | host-global')
})

test('relative paths and aliases cannot re-enter the previous UI workspaces', () => {
  const results = audit({
    ...pendingUI,
    'package.json': JSON.stringify({ workspaces: ['code/**', 'devtools/**'] }),
    'code/previous/renderer/package.json': '{"name":"@thestralui/web"}',
    'code/previous/renderer/src/index.ts': 'export interface View {}',
    'packages/ui/tsconfig.json': JSON.stringify({
      compilerOptions: { paths: { '@host': ['../../code/previous/renderer/src/index'] } },
    }),
    'packages/ui/src/hooks/view.ts':
      "import type {View} from '@host'; export type Host = import('../../../../code/previous/renderer/src/index').View",
  })
  expect(results).toContain('view.ts | legacy-target | @host → code/previous/renderer')
  expect(results).toContain(
    'view.ts | legacy-target | ../../../../code/previous/renderer/src/index → code/previous/renderer'
  )
})

const checkbox = 'packages/ui/src/components/forms/checkbox/'
const checkboxSources = {
  ...pendingUI,
  'packages/core/src/controls/decide.ts': 'export type Mode = "drawn" | "native"',
  'packages/contracts/src/rendering/host.ts': 'export interface Host { tag: string }',
  [checkbox + 'index.ts']: "export * from './checkbox.parts'",
  [checkbox + 'checkbox.model.ts']:
    "import type {Mode} from '../../../../../core/src/controls/decide'; export const enabled = (mode: Mode) => mode === 'native'",
  [checkbox + 'checkbox.parts.tsx']:
    "import type {Host} from '../../../../../contracts/src/rendering/host'; import {enabled} from './checkbox.model'; export function Checkbox(host: Host) { return enabled('drawn') && host.tag }",
}

test('component folders require a group, a kebab-case name and an index', () => {
  expect(audit(checkboxSources)).toBe('')
  const results = audit({
    ...checkboxSources,
    'packages/ui/src/components/other/badge/index.ts': 'export const Badge = null',
    'packages/ui/src/components/layout/FastList/index.ts': 'export const List = null',
    'packages/ui/src/components/forms/input/input.parts.tsx':
      'export function Input() {}',
    'packages/ui/src/components/registry-manifest.ts': 'export type Id = string',
  })
  expect(results).toContain('components/other/badge | component-group | other')
  expect(results).toContain('components/layout/FastList | component-name | FastList')
  expect(results).toContain('components/forms/input | component-entry | index.ts')
  expect(results).not.toContain('registry-manifest')
})

test('components reject platform bindings, host reads and forwarding variants on either target', () => {
  const results = audit({
    ...checkboxSources,
    [checkbox + 'checkbox.skin.tsx']:
      "import {View} from 'react-native'; export function Skin(){ return globalThis['document'].querySelector('input') }",
    [checkbox + 'checkbox.parts.native.tsx']:
      "import * as ui from './checkbox.parts'; export const Checkbox = ui.Checkbox",
    [checkbox + 'use-checkbox.ts']:
      "export type Input = import('react-dom').Root; export function read() { return require('../../../../../platforms/web/src/system-ui/controls') }",
    [checkbox + 'checkbox.manifest.ts']: 'export const name = navigator.language',
    'packages/platforms/web/src/system-ui/controls.ts': 'export const host = {}',
    'packages/ui/src/behaviors/focus/checkbox.ts':
      "export type {Checkbox} from '../../components/forms/checkbox'",
  })
  expect(results).toContain('checkbox.skin.tsx | dependency | react-native')
  expect(results).toContain("checkbox.skin.tsx | host-global | globalThis['document']")
  expect(results).toContain('checkbox.parts.native.tsx | ui-forwarder')
  expect(results).toContain('use-checkbox.d.ts | dependency | react-dom')
  expect(results).toContain(
    'use-checkbox.ts | ring | ../../../../../platforms/web/src/system-ui/controls → platforms/web'
  )
  expect(results).toContain('checkbox.manifest.ts | host-global | navigator')
  expect(results).toContain(
    'focus/checkbox.ts | ui-direction | packages/ui/src/components/forms/checkbox'
  )
})

test('component models and their declarations are portable even before the UI package switch', () => {
  const results = audit({
    ...checkboxSources,
    [checkbox + 'state.model.ts']:
      "import type {Checkbox} from './checkbox.parts'; import type {Ref} from 'react'; let current: Checkbox; export type Field = HTMLInputElement",
    [checkbox + 'grid.model.ts']:
      "import type {Host} from '../../../../../contracts/src/rendering/host'; export function fit() { return process.env.WIDTH }",
    [checkbox + 'checkbox.model.native.ts']: 'export const enabled = () => true',
  })
  expect(results).toContain('state.model.ts | dependency | react')
  expect(results).toContain('state.model.ts | model | ' + checkbox + 'checkbox.parts')
  expect(results).toContain('state.model.ts | core-state | current')
  expect(results).toContain(
    "state.model.d.ts | declarations | Cannot find name 'HTMLInputElement'"
  )
  expect(results).toContain('grid.model.ts | host-global | process')
  expect(results).toContain(
    'grid.model.ts | ring | ../../../../../contracts/src/rendering/host → contracts'
  )
  expect(results).toContain('checkbox.model.native.ts | model-variant')
})
