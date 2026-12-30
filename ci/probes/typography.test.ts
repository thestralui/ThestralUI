import { expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'
import { typographyViolations } from './typography.gate'
test('rejects physical font literals in fallbacks and theme bypasses in CSS', () => {
  const source = `
    const family = native ? 'System' : 'Arial'
    const control = {fontFamily: family, fontSize: native ? 13 : 16}
    const node = <Text fontSize={12}/>
    const css = ".input {font:500 .9375rem system-ui;}"
  `
  expect(typographyViolations('widget.tsx', source)).toHaveLength(6)
})
test('accepts sizes and families resolved through the theme', () => {
  expect(
    typographyViolations(
      'widget.tsx',
      `const node = <Text fontFamily="body" fontSize="sm" style={role.style}/>`
    )
  ).toEqual([])
})

test('the workflow rejects a physical font size in a component source', () => {
  const name = 'typography'
  withSourceFixture(name, (root) => {
    const file = join(
      root,
      'packages/ui/src/components/surfaces/glass/glass.parts.native.tsx'
    )
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, 'export const title = <Text fontSize="sm" />')
    const clean = runFixtureGate(root, [name])
    writeFileSync(file, 'export const title = <Text fontSize={17} />')
    proveGateRejection(
      name,
      clean,
      runFixtureGate(root, [name]),
      /use-type-token.*fontSize: 17/
    )
  })
})
