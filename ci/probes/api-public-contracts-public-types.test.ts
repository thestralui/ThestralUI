import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { audit } from './api-public-contracts-public-types.gate'
import { declarationEntries, readDeclarations } from './api-public-contracts-declarations'
import { proveGateRejection } from './self-test'
import { withTypeFixture } from './api-public-contracts-type-fixture'

test('S-09 rejects any exports and props, and a component replaced with data', async () => {
  await withTypeFixture('api-public-contracts-public-types', async (root, decl, run) => {
    const cases = join(root, 'tests/consumers/api-types')
    await mkdir(cases, { recursive: true })
    await writeFile(
      join(cases, 'consumer-cases.json'),
      JSON.stringify({ thestralui: { Button: {} }, 'thestralui/button': { Button: {} } })
    )
    await writeFile(
      join(dirname(decl), 'package.json'),
      JSON.stringify({
        name: 'thestralui',
        version: '1.0.0',
        exports: {
          '.': { types: './index.d.ts' },
          './button': { types: './index.d.ts' },
        },
      })
    )
    await writeFile(decl, 'export function Button(props: { value: string }): null')
    const before = run()
    await writeFile(
      decl,
      'export const valid: string; export const Button: number; export const value: any; export type Legacy = any; export function Field(props: { label: any }): null'
    )
    const seeded = run()
    expect(seeded.status, seeded.output).toBe(1)
    proveGateRejection(
      'api-public-contracts-public-types',
      before,
      seeded,
      /\[any-export\] thestralui . value/
    )
    expect(seeded.output).not.toContain('[any-export] thestralui . valid')
    expect(seeded.output).toContain('[any-export] thestralui . value')
    expect(seeded.output).toContain('[any-export] thestralui . Legacy')
    expect(seeded.output).toContain('[any-component-prop] thestralui . Field.label')
    expect(seeded.output).toContain('[non-callable-component] thestralui . Button')
    expect(seeded.output).toContain('[non-callable-component] thestralui ./button Button')
  })
}, 60000)

test('directory types and conditional exports resolve to the same installed declaration', async () => {
  const packed = await mkdtemp(join(tmpdir(), 'packed-entry-'))
  try {
    await mkdir(join(packed, 'src'))
    await writeFile(join(packed, 'src/index.ts'), 'export type Version = 1')
    const manifest = { types: './src', exports: { '.': { types: './src/index.ts' } } }
    const file = join(packed, 'package.json')
    await writeFile(file, JSON.stringify(manifest))
    const pkg = { name: 'test', version: '1.0.0', dir: 'packages/test', packed }
    expect(declarationEntries(pkg).map((entry) => entry.path)).toEqual([
      join(packed, 'src/index.ts'),
    ])
    await writeFile(join(packed, 'legacy.d.ts'), 'export type Legacy = true')
    await writeFile(file, JSON.stringify({ ...manifest, types: './legacy.d.ts' }))
    expect(declarationEntries(pkg).map((entry) => entry.conditions)).toEqual([
      ['types'],
      ['manifest-types'],
    ])
  } finally {
    await rm(packed, { recursive: true, force: true })
  }
})

test('only the generated, type-only RN Object base is exempt from component inference', async () => {
  const packed = await mkdtemp(join(tmpdir(), 'native-object-base-'))
  try {
    const dir = 'packages/ui'
    const pkg = {
      name: '@thestralui/ui',
      version: '1.0.0',
      dir,
      packed,
    }
    const src = join(packed, 'types/styling/types/native')
    await mkdir(src, { recursive: true })
    await writeFile(
      join(packed, 'package.json'),
      JSON.stringify({
        exports: {
          './styling/types/native/index': {
            legacy: { types: './types/styling/types/native/legacy.d.ts' },
            types: './types/styling/types/native/index.d.ts',
          },
        },
      })
    )
    const generated = join(src, 'generated.d.ts')
    const barrel = "export type * from './generated.js'"
    for (const entry of ['legacy', 'index'])
      await writeFile(join(src, entry + '.d.ts'), barrel)
    const inspect = async () =>
      (await audit(readDeclarations({ consumer: packed, packages: [pkg] }))).violations
    const base = 'export declare const ReadOnlyNodeBase: typeof Object'
    await writeFile(generated, base)
    expect(await inspect()).toEqual([])
    await writeFile(generated, base + '; export declare const Other: typeof Object')
    expect((await inspect()).map((v) => v.snippet)).toEqual(
      Array(2).fill(pkg.name + ' ./styling/types/native/index Other(props)')
    )
    await writeFile(
      generated,
      'export declare const ReadOnlyNodeBase: (props: any) => null'
    )
    expect((await inspect()).map((v) => v.rule)).toEqual(
      Array(2).fill('any-component-prop')
    )
    await writeFile(generated, 'declare const Object: (props: any) => null; ' + base)
    expect(
      (await inspect()).filter((v) => v.snippet.endsWith('ReadOnlyNodeBase(props)'))
    ).toHaveLength(2)
    await writeFile(generated, base)
    await writeFile(join(src, 'legacy.d.ts'), "export * from './generated.js'")
    expect((await inspect()).map((v) => v.path)).toEqual([
      dir + '/types/styling/types/native/legacy.d.ts',
    ])
  } finally {
    await rm(packed, { recursive: true, force: true })
  }
}, 60000)
