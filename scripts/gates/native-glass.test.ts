import { test } from 'bun:test'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

test('rejects independent glass paint in an iOS consumer with a clean native host', () => {
  withSourceFixture('native-glass', (root) => {
    const src = join(root, 'code/ui/example/src')
    mkdirSync(src, { recursive: true })
    // The clean fixture exercises the installed native library through its public API.
    symlinkSync(resolve('code/ui/components-test'), join(root, 'code/ui/components-test'))
    const file = join(src, 'Action.ios.tsx')
    const prefix = "import { Glass as Surface } from 'thestralui'\n"
    const invalid =
      prefix +
      'export const Action = () => <Surface><View style={{ backgroundColor: "white" }} /></Surface>\n'
    writeFileSync(file.replace('.ios.', '.android.'), invalid)
    writeFileSync(file.replace('.ios.', '.'), invalid)
    writeFileSync(
      file,
      prefix +
        'export const Action = () => <Surface tint="cream"><Text>Go</Text></Surface>\n'
    )
    const before = runFixtureGate(root, ['native-glass'])
    writeFileSync(file, invalid)
    proveGateRejection(
      'native-glass',
      before,
      runFixtureGate(root, ['native-glass']),
      /Action\.ios\.tsx:2 .*no-layered-glass.*backgroundColor/
    )
    // A product can hide the backdrop behind a separate, renamed component.
    writeFileSync(
      join(src, 'material.tsx'),
      prefix +
        'export const Frost = props => <Surface {...props} />\n' +
        'export const FrostFill = props => <Frost style={StyleSheet.absoluteFillObject} {...props} />\n'
    )
    writeFileSync(
      file,
      "import { FrostFill as Chrome } from './material'\n" +
        'export const Action = () => <Pressable><Chrome/><Text>Go</Text></Pressable>\n'
    )
    proveGateRejection(
      'native-glass',
      before,
      runFixtureGate(root, ['native-glass']),
      /material\.tsx:3 .*no-layered-glass.*separate backdrop/
    )
  })
}, 120_000)
