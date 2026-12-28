import { expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { glassTintViolations } from './glass-tint.gate'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

test('the gate rejects a planted opaque theme tint consumed through a material preset', () => {
  withSourceFixture('glass-tint', (root) => {
    const dir = join(root, 'code/ui/example/src')
    mkdirSync(dir, { recursive: true })
    const palette = join(dir, 'theme.ts')
    writeFileSync(palette, "export const dark = { credit: 'rgba(45,44,52,0.60)' }")
    writeFileSync(
      join(dir, 'Toast.tsx'),
      [
        "import { Glass as Surface } from '@thestralui/glass'",
        "const materials = { notice: {tint: 'credit'}, nav: {tint: 'ink/40'} } as const",
        'export const Toast = ({material}) => <Surface {...materials[material]} />',
      ].join('\n')
    )
    const options = { ...process.env, THESTRALUI_UI_WORKSPACE: '' }
    const before = runFixtureGate(root, ['glass-tint'], options)
    writeFileSync(palette, "export const dark = { credit: 'rgba(45,44,52,0.86)' }")
    proveGateRejection(
      'glass-tint',
      before,
      runFixtureGate(root, ['glass-tint'], options),
      /Toast\.tsx:2 Glass tint "credit" reaches 86%/
    )
  })
})

test('opacity bounds include modern alpha, absolute colors, aliases, spreads and resolved theme values', () => {
  const modules = [
    {
      path: 'theme.ts',
      source: "export const light = { opaque: '#abc', safe: '#abcdef99' }",
    },
    {
      path: 'example.tsx',
      source: `
      import * as UI from 'thestralui'
      const tint = active ? 'rgba(0,0,0,0.601)' : 'safe'
      const justified = { tint: 'ink/95', opaqueTint: 'Conceal the protected preview.' }
      const options = { ...justified, opaqueTint: '  ' }
      const material = <UI.Glass tint={tint}/>
      const guarded = <UI.Glass {...options}/>
      const allowed = <UI.Glass {...justified}/>
      const unreasoned = <UI.Glass tint="rgb(0 0 0 / 61%)" opaqueTint />
      const Plate = UI.Glass
      const direct = <Plate tint={theme.opaque.val}/>
      const unrelated = <Icon tint="#fff" />
    `,
    },
  ]
  expect(glassTintViolations(modules).map((row) => row.message)).toEqual([
    expect.stringContaining('60.1%'),
    expect.stringContaining('95%'),
    expect.stringContaining('61%'),
    expect.stringContaining('100%'),
  ])
})

test('the CLI includes an external application with its own palette in the tint check', () => {
  withSourceFixture('glass-tint', (root) => {
    const library = join(root, 'code/ui/example/src')
    const app = join(root, 'consumer')
    const ui = join(app, 'packages/controls/src')
    mkdirSync(library, { recursive: true })
    mkdirSync(ui, { recursive: true })
    writeFileSync(
      join(library, 'Panel.tsx'),
      "export const Host = () => <Glass tint='surface/40'/>"
    )
    writeFileSync(join(ui, 'theme.ts'), "export const dark = { panel: '#222222dd' }")
    const surface = join(ui, 'Notice.tsx')
    writeFileSync(
      surface,
      "import { Glass } from 'thestralui'\nexport const Notice = () => <Glass tint='panel' opaqueTint='Protect the hidden preview.' />"
    )
    const env = { ...process.env, THESTRALUI_UI_WORKSPACE: app }
    const before = runFixtureGate(root, ['glass-tint'], env)
    writeFileSync(
      surface,
      "import { Glass } from 'thestralui'\nexport const Notice = () => <Glass tint='panel' opaqueTint=' ' />"
    )
    proveGateRejection(
      'glass-tint',
      before,
      runFixtureGate(root, ['glass-tint'], env),
      /consumer\/packages\/controls\/src\/Notice\.tsx:2 Glass tint "panel" reaches 86.67%/
    )
  })
})

test('the palette gate checks application-supplied contrast colors in DynamicColorIOS', () => {
  const source = `
    import { DynamicColorIOS as nativeColor } from 'react-native'
    const palette = {notice: nativeColor({light:'#fff6',dark:'#2226',highContrastLight:'#ffff',highContrastDark:'#222e'})}
    const scene = <Glass tint="notice"/>
  `
  expect(
    glassTintViolations([{ path: 'theme.tsx', source }]).map((row) => row.message)
  ).toEqual([expect.stringContaining('reaches 100%')])
})
