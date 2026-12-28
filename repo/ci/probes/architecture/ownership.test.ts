import { test } from 'bun:test'
import { assertViolation } from './fixture'

const base = 'code/ui/control'
const source = base + '/src/Control.tsx'
const clean = {
  [base + '/package.json']: JSON.stringify({ name: '@thestralui/control' }),
  [source]: 'export const Control = () => <button />',
  'repo/ci/gates/primitive-owners.json': JSON.stringify([
    { file: source, symbol: 'Control', hosts: ['button'] },
  ]),
}

test('raw hosts require the exact owning symbol, including through native and React aliases', async () => {
  await assertViolation(
    'S-10',
    clean,
    {
      [base + '/src/Other.native.tsx']: `
        import * as Native from 'react-native'
        import { createElement as el } from 'react'
        const Press = Native.Pressable
        export const Other = () => el(Press)
      `,
    },
    /Other.*Pressable/
  )
})

test('following a local raw-host substitute through a barrel reports its consumer', async () => {
  await assertViolation(
    'S-10',
    clean,
    {
      [base + '/src/Custom.tsx']: 'export const Custom = () => <div role="button" />',
      [base + '/src/barrel.ts']: "export { Custom as Action } from './Custom'",
      [base + '/src/Other.tsx']:
        "import { Action } from './barrel'; export const Other = () => <Action />",
    },
    /Other.*local-substitute.*Custom/
  )
})

test('a nested function cannot borrow its outer primitive owner registration', async () => {
  await assertViolation(
    'S-10',
    clean,
    {
      [source]:
        'export function Control() { function Control() { return <button /> }; return <Control /> }',
    },
    /primitive-owner.*button/
  )
})

test('native host re-exports preserve their original identity through aliases', async () => {
  await assertViolation(
    'S-10',
    clean,
    {
      [base + '/src/reexport.native.ts']:
        "import { View as Raw } from 'react-native'; export { Raw as Box }",
    },
    /primitive-reexport.*View/
  )
})

test('owner registration must identify a declaration in the production scan', async () => {
  await assertViolation(
    'S-10',
    clean,
    { [source]: 'export const Renamed = () => null' },
    /owner-registry.*Control/
  )
})
