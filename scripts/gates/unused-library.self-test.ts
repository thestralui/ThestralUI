import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

withSourceFixture('unused-library', (root) => {
  const name = 'unused-library'
  const pkg = join(root, 'code/ui/components-test')
  mkdirSync(join(pkg, 'src'), { recursive: true })
  writeFileSync(
    join(root, 'package.json'),
    JSON.stringify({ name: 'fixture', workspaces: ['code/ui/*'] })
  )
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({
      name: '@thestralui/components-test',
      devDependencies: { vitest: '*' },
      source: 'src/index.ts',
      exports: {
        '.': './dist/esm/index.mjs',
        './external': './dist/esm/public-api.mjs',
        './controls.css': './controls.css',
      },
    })
  )
  writeFileSync(
    join(pkg, 'src/index.ts'),
    "export const entry = true\nexport { used } from './internal'\n"
  )
  writeFileSync(join(pkg, 'controls.css'), '.control { display: block }')
  writeFileSync(join(pkg, 'controls.d.css.ts'), 'export {}')
  writeFileSync(join(pkg, 'src/public-api.ts'), 'export const publicSubpath = true\n')
  writeFileSync(
    join(pkg, 'src/internal.ts'),
    'export const used = true\nexport const usedInTest = true\n'
  )
  writeFileSync(
    join(pkg, 'sample.web.test.ts'),
    "import { usedInTest } from './src/internal'\nconsole.log(usedInTest)\n"
  )
  const clean = runFixtureGate(root, [name])
  writeFileSync(
    join(pkg, 'src/internal.ts'),
    'export const used = true\nexport const unused = true\nexport const usedInTest = true\n'
  )
  writeFileSync(join(pkg, 'src/orphan.ts'), 'export const orphan = true\n')
  const seeded = runFixtureGate(root, [name])
  assert.equal(seeded.status, 1, seeded.output)
  assert.match(seeded.output, /src\/internal\.ts:2 \[unused-export\] unused/)
  proveGateRejection(name, clean, seeded, /src\/internal\.ts:2 \[unused-export\] unused/)
  assert.ok(seeded.output.includes('2 findings, 0 baseline rows'), seeded.output)
  assert.match(seeded.output, /src\/orphan\.ts \[unused-file\]/)
  assert.ok(!seeded.output.includes('public-api.ts'), seeded.output)
})
console.log('PASS unused-library seeded fixture')

withSourceFixture('unused-library', (root) => {
  const dir = join(root, 'code/ui/sample')
  const src = join(dir, 'src')
  mkdirSync(src, { recursive: true })
  writeFileSync(
    join(root, 'package.json'),
    JSON.stringify({ name: 'fixture', workspaces: ['code/ui/*'] })
  )
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'sample', source: 'src/index.ts' })
  )
  writeFileSync(join(src, 'index.ts'), "export { live } from './feature'\n")
  writeFileSync(join(src, 'feature.ts'), "export const live = 'browser'\n")
  writeFileSync(join(src, 'feature.ios.ts'), "export const live = 'ios'\n")
  const native = join(src, 'feature.native.ts')
  writeFileSync(native, "export const live = 'android'\n")
  const clean = runFixtureGate(root, ['unused-library'])
  assert.equal(clean.status, 0, clean.output)

  writeFileSync(native, "export const live = 'android'\nexport const abandoned = true\n")
  writeFileSync(join(src, 'detached.native.ts'), 'export const detached = true\n')
  const seeded = runFixtureGate(root, ['unused-library'])
  assert.equal(seeded.status, 1, seeded.output)
  assert.match(seeded.output, /feature\.native\.ts:2 \[unused-export\] abandoned/)
  assert.match(seeded.output, /detached\.native\.ts \[unused-file\]/)
  assert.match(seeded.output, /2 findings, 0 baseline rows/)
})
