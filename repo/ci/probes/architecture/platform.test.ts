import { test } from 'bun:test'
import { assertViolation } from './fixture'

const pkg = 'code/ui/platform-example'
const file = pkg + '/src/shared.ts'
const clean = {
  [pkg + '/package.json']: JSON.stringify({
    name: '@thestralui/platform-example',
    source: 'src/index.ts',
    exports: { '.': './src/index.ts' },
  }),
  [pkg + '/src/index.ts']: "export * from './shared'",
  [file]: 'export const hasHost = (el: HTMLElement) => !!el',
}

test('S-11 follows a shared module into native and rejects an unguarded DOM constructor', async () => {
  await assertViolation(
    'S-11',
    clean,
    {
      [file]: 'export const hasHost = (el: unknown) => el instanceof HTMLElement',
    },
    /native.*HTMLElement/
  )
})

test('S-11 respects web guards, shadowed globals, types and platform siblings', async () => {
  const index = pkg + '/src/index.ts'
  const fallback = pkg + '/src/host.ts'
  const native = pkg + '/src/host.native.ts'
  const guarded = {
    ...clean,
    [index]: "export * from './shared'; export * from './host'",
    [fallback]: "'use client'; export const host = () => document.body",
    [native]: 'export const host = (document: {body:string}) => document.body',
    [file]:
      "export const hasHost = (el: unknown) => typeof HTMLElement !== 'undefined' && el instanceof HTMLElement",
  }
  await assertViolation(
    'S-11',
    guarded,
    {
      [file]:
        "export const hasHost = (el: unknown) => typeof HTMLElement === 'undefined' && el instanceof HTMLElement",
    },
    /native.*HTMLElement/
  )
})

test('S-11 rejects a native renderer import in a web file', async () => {
  await assertViolation(
    'S-11',
    clean,
    {
      [pkg + '/src/host.web.ts']: "export { View } from 'react-native'",
    },
    /web.*react-native/
  )
})

test('S-11 rejects a dynamic DOM renderer import in a native file', async () => {
  await assertViolation(
    'S-11',
    clean,
    {
      [pkg + '/src/host.native.ts']:
        "export const renderer = () => import('react-dom/client')",
    },
    /native.*react-dom\/client/
  )
})

test('S-11 checks extensionless imports of renderer-only files', async () => {
  await assertViolation(
    'S-11',
    { ...clean, [pkg + '/src/platform.web.ts']: 'export const host = true' },
    { [pkg + '/src/host.native.ts']: "export { host } from './platform'" },
    /native imports \.\/platform/
  )
})

test('S-11 follows the imported DOM capability guard to its definition', async () => {
  const guard = pkg + '/src/capability.ts'
  await assertViolation(
    'S-11',
    {
      ...clean,
      [guard]:
        "export const canUseDOM = !!(typeof window !== 'undefined' && window.document && window.document.createElement)",
      [file]:
        "'use client'; import { canUseDOM as hasDOM } from './capability'; export const body = () => hasDOM ? document.body : null",
    },
    { [guard]: 'export const canUseDOM = true' },
    /native DOM access: document\.body/
  )
})

test('S-11 evaluates the guard implementation selected on native', async () => {
  const guard = pkg + '/src/capability.native.ts'
  await assertViolation(
    'S-11',
    {
      ...clean,
      [file]:
        "'use client'; import { canUseDOM } from './capability'; export const host = () => canUseDOM ? window.location : null",
      [pkg + '/src/capability.web.ts']:
        "export const canUseDOM = typeof window !== 'undefined'",
      [guard]: "export const canUseDOM = typeof window !== 'undefined'",
    },
    { [guard]: 'export const canUseDOM = true' },
    /native DOM access: window\.location/
  )
})

test('S-11 distinguishes a safe constructor probe from an unguarded call', async () => {
  const probe = "const Host = globalThis['DOMRect']; "
  await assertViolation(
    'S-11',
    {
      ...clean,
      [file]: probe + 'export const rect = () => Host ? new Host() : null',
    },
    { [file]: probe + 'export const rect = () => new Host()' },
    /native DOM access: new Host\(\)/
  )
})

test('S-11 permits installing a native shim and rejects consuming it unguarded', async () => {
  await assertViolation(
    'S-11',
    { ...clean, [file]: "globalThis['matchMedia'] = () => false" },
    { [file]: "globalThis['matchMedia']('screen')" },
    /native DOM access: globalThis\['matchMedia'\]\('screen'\)/
  )
})
