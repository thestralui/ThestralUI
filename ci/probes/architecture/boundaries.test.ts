import { test } from 'bun:test'
import { assertViolation } from './fixture'

const foundation = 'packages/core'
const widget = 'packages/ui/widget'
const source = foundation + '/src/index.ts'
const clean = {
  [foundation + '/package.json']: JSON.stringify({ name: '@thestralui/core' }),
  [source]: 'export const ok = true',
  [widget + '/package.json']: JSON.stringify({
    name: '@thestralui/widget',
    exports: {
      '.': './src/index.ts',
      './parts/*': './src/*.ts',
      './parts/private/*': null,
    },
  }),
  [widget + '/src/index.ts']: 'export const visible = true',
  [widget + '/src/private.ts']: 'export type Internal = boolean',
}

test('S-12 honors explicit, wildcard and excluded package exports', async () => {
  const consumer = 'packages/ui/consumer/src/index.ts'
  await assertViolation(
    'S-12',
    {
      ...clean,
      'packages/ui/consumer/package.json': '{"name":"@thestralui/consumer"}',
      [consumer]: "import '@thestralui/widget/parts/public'",
    },
    {
      [consumer]:
        "export type { Internal } from '@thestralui/widget/parts/private/secret'",
    },
    /widget\/parts\/private\/secret/
  )
})

test('S-12 rejects the private web types directory used by menus and portals', async () => {
  const portal = 'packages/thestralui/src/setup/behaviors/portal/index.ts'
  await assertViolation(
    'S-12',
    {
      ...clean,
      'packages/thestralui/package.json': '{"name":"thestralui"}',
      'packages/platforms/web/package.json':
        '{"name":"@thestralui/web","exports":{"./react-native-compat/index":"./src/react-native-compat/index.ts"}}',
      'packages/platforms/web/src/react-native-compat/index.ts':
        'export type ViewProps = { zIndex?: number }',
      [portal]:
        "import type { ViewProps } from '@thestralui/web/react-native-compat/index'",
    },
    { [portal]: "import type { ViewProps } from '@thestralui/web/types'" },
    /@thestralui\/web\/types/
  )
})

test('S-12 rejects cross-workspace relative imports', async () => {
  await assertViolation(
    'S-12',
    clean,
    { [widget + '/src/index.ts']: "import '../../../core/src/index'" },
    /core\/src\/index/
  )
})

test('S-13 rejects fixture, test app and story imports from production', async () => {
  await assertViolation(
    'S-13',
    {
      ...clean,
      'apps/harness/package.json': '{"name":"@thestralui/test-app"}',
      [foundation + '/src/example.test.ts']: "import './__fixtures__/item'",
    },
    {
      [source]:
        "export * from './__fixtures__/item'; import '@thestralui/test-app'; import './button.stories'",
    },
    /__fixtures__[\s\S]*@thestralui\/test-app[\s\S]*button\.stories/
  )
})

test('S-14 rejects product aliases, routers and application-owned I/O', async () => {
  await assertViolation(
    'S-14',
    { ...clean, [source]: 'export const load = (fetch: () => string) => fetch()' },
    {
      [source]:
        "import '@/server/account'; require('expo-router'); new globalThis.WebSocket(url)",
    },
    /server\/account[\s\S]*expo-router[\s\S]*WebSocket/
  )
})

test('S-15 rejects upward source and package dependencies independently', async () => {
  await assertViolation(
    'S-15',
    clean,
    {
      [source]: "import type { ButtonProps } from '@thestralui/widget'",
      [foundation + '/package.json']: JSON.stringify({
        name: '@thestralui/core',
        peerDependencies: { '@thestralui/widget': '*' },
      }),
    },
    /peerDependencies.*@thestralui\/widget[\s\S]*src\/index\.ts.*@thestralui\/widget/
  )
})

const adapter = 'packages/integrations/styling/frontend'
const viteEntry = adapter + '/src/vite.ts'
const frontendManifest = {
  name: '@thestralui/frontend',
  exports: { '.': './src/index.ts', './vite': './src/vite.ts' },
  dependencies: { '@thestralui/compiler': '*' },
  peerDependencies: { vite: '*' },
  peerDependenciesMeta: { vite: { optional: true } },
}
const buildIntegration = {
  [adapter + '/package.json']: JSON.stringify(frontendManifest),
  [adapter + '/src/index.ts']: 'export const view = true',
  [viteEntry]: "import type { Plugin } from 'vite'; import '@thestralui/compiler'",
  'devtools/bundlers/plugin/package.json': JSON.stringify({
    name: '@thestralui/compiler',
    peerDependencies: { vite: '*' },
    exports: { '.': './src/index.ts', './internal': './src/internal.ts' },
  }),
  'devtools/bundlers/plugin/src/index.ts': 'export const plugin = true',
  'devtools/bundlers/plugin/src/internal.ts': 'export const hidden = true',
}
const bothEdges =
  /dependencies @thestralui\/compiler[\s\S]*src\/vite\.ts.*@thestralui\/compiler/

const peerManifest = {
  ...frontendManifest,
  dependencies: {},
  peerDependencies: { vite: '*', '@thestralui/compiler': '*' },
  peerDependenciesMeta: {
    vite: { optional: true },
    '@thestralui/compiler': { optional: true },
  },
}
const peerIntegration = {
  ...buildIntegration,
  [adapter + '/package.json']: JSON.stringify(peerManifest),
}

test('S-15 only permits an optional compiler peer in an isolated Vite entry', async () => {
  await assertViolation(
    'S-15',
    peerIntegration,
    {
      [adapter + '/package.json']: JSON.stringify({
        ...peerManifest,
        peerDependenciesMeta: frontendManifest.peerDependenciesMeta,
      }),
    },
    /peerDependencies @thestralui\/compiler[\s\S]*src\/vite\.ts.*@thestralui\/compiler/
  )
})

test('S-15 rejects runtime access to an optional compiler peer', async () => {
  await assertViolation(
    'S-15',
    peerIntegration,
    { [adapter + '/src/index.ts']: "import '@thestralui/compiler'" },
    /peerDependencies @thestralui\/compiler[\s\S]*src\/index\.ts.*@thestralui\/compiler/
  )
})

test('S-15 requires a public compiler root even for a Vite integration', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    {
      [viteEntry]:
        "import type { Plugin } from 'vite'; import '@thestralui/compiler/internal'",
    },
    bothEdges
  )
})

test('S-15 rejects a compiler manifest dependency without a matching adapter import', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    { [viteEntry]: "import type { Plugin } from 'vite'" },
    /dependencies @thestralui\/compiler/
  )
})

test('S-15 rejects a runtime re-export of a Vite integration through a helper', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    {
      [adapter + '/src/index.ts']: "export * from './helper'",
      [adapter + '/src/helper.ts']: "export * from './vite'",
    },
    bothEdges
  )
})

test('S-15 rejects aliases of a Vite integration in runtime export conditions', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    {
      [adapter + '/package.json']: JSON.stringify({
        ...frontendManifest,
        exports: {
          ...frontendManifest.exports,
          './util': { node: './dist/cjs/vite.cjs' },
        },
      }),
    },
    bothEdges
  )
})

test('S-15 rejects runtime imports of a compiler shared with a Vite integration', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    { [adapter + '/src/index.ts']: "export * from '@thestralui/compiler'" },
    /dependencies @thestralui\/compiler[\s\S]*src\/index\.ts.*@thestralui\/compiler/
  )
})

test('S-15 rejects a public Vite adapter imported by a different runtime package', async () => {
  await assertViolation(
    'S-15',
    {
      ...buildIntegration,
      [widget + '/package.json']: JSON.stringify({ name: '@thestralui/widget' }),
      [widget + '/src/index.ts']: 'export const button = true',
    },
    { [widget + '/src/index.ts']: "import '@thestralui/frontend/vite'" },
    bothEdges
  )
})

test('S-15 rejects a native runtime entry pointing at the Vite integration', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    {
      [adapter + '/package.json']: JSON.stringify({
        ...frontendManifest,
        'react-native': './dist/esm/vite.native.js',
      }),
    },
    bothEdges
  )
})

test('S-15 rejects relative runtime imports of the built Vite adapter', async () => {
  for (const source of [
    "export * from '../dist/esm/vite.mjs'",
    "require('../dist/cjs/vite.cjs')",
  ]) {
    await assertViolation(
      'S-15',
      buildIntegration,
      { [adapter + '/src/index.ts']: source },
      bothEdges
    )
  }
})

test('S-15 rejects the Vite integration as the legacy typings entry', async () => {
  await assertViolation(
    'S-15',
    buildIntegration,
    {
      [adapter + '/package.json']: JSON.stringify({
        ...frontendManifest,
        typings: './types/vite.d.ts',
      }),
    },
    bothEdges
  )
})
