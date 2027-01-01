import { expect, test } from 'bun:test'
import { assertViolation } from './fixture'
import { exportTarget } from './project'

const base = 'packages/ui'
const index = base + '/src/index.ts'
const widget = base + '/src/Widget.tsx'
const packageJson = JSON.stringify({
  name: '@thestralui/control',
  source: 'src/index.ts',
  exports: { '.': './src/index.ts' },
})
const clean = {
  [base + '/package.json']: packageJson,
  [index]: "export { Widget } from './Widget'",
  [widget]:
    "'use client'; import { useState as state } from 'react'; export const Widget = () => state(0)",
}

test('a public runtime re-export must retain a boundary on the path to hooks', async () => {
  await assertViolation(
    'S-17',
    clean,
    {
      [widget]:
        "import { useState as state } from 'react'; export const Widget = () => state(0)",
    },
    /missing.*boundary/
  )
})

test('static client boundaries ignore type-only imports, safe hooks, and shadowed browser globals', async () => {
  await assertViolation(
    'S-17',
    clean,
    {
      [widget]:
        "'use client'; import { useMemo as memo } from 'react'; import type { X } from 'client-only'; export const Widget = (window: X) => memo(() => window, [window])",
    },
    /unnecessary.*use client/
  )
})

test('client boundaries may not forward static runtime modules', async () => {
  await assertViolation(
    'S-17',
    clean,
    {
      [widget]: clean[widget] + "; export { color } from './palette'",
      [base + '/src/palette.ts']: "export const color = 'red'",
    },
    /forward.*palette/
  )
})

test('a published web module must preserve its source client directive', async () => {
  const output = base + '/dist/esm/index.mjs'
  const withOutput = {
    [base + '/package.json']: JSON.stringify({
      name: '@thestralui/control',
      source: 'src/index.ts',
      exports: { '.': { import: './dist/esm/index.mjs' } },
    }),
    [index]: clean[widget],
    [output]: clean[widget],
  }
  await assertViolation(
    'S-17',
    withOutput,
    { [output]: clean[widget].replace("'use client';", '') },
    /published.*use client/
  )
})

test('the published Spinner entry keeps its client directive', async () => {
  const manifest = await Bun.file(
    new URL('../../../packages/thestralui/package.json', import.meta.url)
  ).json()
  const entry = exportTarget(manifest.exports, './spinner', 'web')
  expect(entry).toBeDefined()
  const output = new URL('../../../packages/thestralui/' + entry, import.meta.url)
  const js = await Bun.file(output).text()
  expect(js).toMatch(/^\s*['"]use client['"]/)
})
