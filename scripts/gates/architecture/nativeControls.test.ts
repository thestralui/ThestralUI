import { test } from 'bun:test'
import { assertViolation } from './fixture'

const pkg = 'code/ui/widget/'
const entry = pkg + 'src/Widget.native.tsx'
const clean = {
  [pkg + 'package.json']: '{"name":"@thestralui/widget"}',
  [entry]: "export type { Value } from './PortableWidget'",
  [pkg + 'src/PortableWidget.ts']: 'export type Value = string; export const draw = 1',
}

test('S-18 follows re-exports and lazy edges from native implementations', async () => {
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]: "export * from './intermediate'",
      [pkg + 'src/intermediate.ts']:
        "export const bad = () => import('./PortableWidget')",
    },
    /intermediate.*PortableWidget/
  )
})

test('S-18 isolates shared adapters and the explicit same-style subpath', async () => {
  await assertViolation(
    'S-18',
    clean,
    {
      [pkg + 'src/Adapter.ts']:
        "import {controlHost as host} from '@thestralui/native'; export const View = host('Glass') || require('@thestralui/glass/same-style')",
    },
    /Adapter.*same-style/
  )
})

test('S-18 rejects a renamed platform version decision', async () => {
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]:
        "import {Platform as OS} from 'react-native'; export const glass = OS['Version'] >= 26",
    },
    /Platform.Version/
  )
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]:
        "const { Platform: device } = require('react-native'); const system = device; const { Version: v } = system",
    },
    /Platform.Version/
  )
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]: "import * as RN from 'react-native'; const { Version } = RN['Platform']",
    },
    /Platform.Version/
  )
})

test('S-18 distinguishes Swift API availability from a glass design choice', async () => {
  const swift = pkg + 'ios/Widget.swift'
  await assertViolation(
    'S-18',
    {
      ...clean,
      [swift]: 'if #available(iOS 26, *), liquidGlassActive { button = .glass() }',
    },
    {
      [swift]: 'if #available(iOS 26, *) { button = .glass() }',
    },
    /Liquid Glass/
  )
  await assertViolation(
    'S-18',
    { ...clean, [swift]: 'if #available(iOS 26, *) { setSubtitle() }' },
    {
      [swift]:
        'if #available(iOS 26, *) { if flag { prepare() }\n button = .prominentGlass() }',
    },
    /Liquid Glass/
  )
})

test('S-18 rejects new implementation flags and direct registry probes', async () => {
  await assertViolation(
    'S-18',
    clean,
    { [entry]: "export const control = settings['nativePickerAvailable'] ? a : b" },
    /nativePickerAvailable/
  )
  await assertViolation(
    'S-18',
    clean,
    { [entry]: 'export const control = globalThis.expo?.modules?.Picker' },
    /Expo registry/
  )
})

test('S-18 bars optional and unregistered view resolution in native mode', async () => {
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]: "export * from './optionalNativeView'",
      [pkg + 'src/optionalNativeView.ts']: 'export const view = 1',
    },
    /optionalNativeView/
  )
  await assertViolation(
    'S-18',
    clean,
    { [entry]: "export const Host = require('expo').requireNativeView('LocalView')" },
    /controlHost/
  )
  await assertViolation(
    'S-18',
    clean,
    {
      [entry]:
        "export const probe = require('expo-modules-core')['requireOptionalNativeModule']('LocalView')",
    },
    /controlHost/
  )
})
