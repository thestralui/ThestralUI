import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { declarationEntries } from './api-public-contracts-declarations'
import { proveGateRejection } from './self-test'
import { withTypeFixture } from './api-public-contracts-type-fixture'

test('S-09 rejects any exports and props, and a component replaced with data', async () => {
  await withTypeFixture('api-public-contracts-public-types', async (root, decl, run) => {
    const cases = join(root, 'code/tests/api-types')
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
    const pkg = { name: 'test', version: '1.0.0', dir: 'code/test', packed }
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
