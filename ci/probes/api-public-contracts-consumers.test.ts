import { expect, test } from 'bun:test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { proveGateRejection } from './self-test'
import { withTypeFixture } from './api-public-contracts-type-fixture'

test('S-40 rejects narrowing an accepted input and erasing the rejected input', async () => {
  await withTypeFixture('api-public-contracts-consumers', async (root, decl, run) => {
    const core = join(root, 'packages/thestralui')
    await mkdir(core, { recursive: true })
    await writeFile(
      join(core, 'package.json'),
      JSON.stringify({
        name: 'thestralui',
        version: '1.0.0',
        types: './index.d.ts',
        exports: {
          '.': { types: './index.d.ts' },
          './styling': { types: './styling.d.ts' },
          './field': { types: './field.d.ts' },
        },
        files: ['index.d.ts', 'styling.d.ts', 'field.d.ts'],
      })
    )
    await writeFile(join(core, 'styling.d.ts'), 'export type Smoke = true')
    const field = join(core, 'field.d.ts')
    await writeFile(field, 'export function Field(props: { mode: "open" }): null')
    const dir = join(root, 'tests/consumers/api-types')
    await mkdir(dir, { recursive: true })
    const sample = { prop: 'mode', accept: '"open"', reject: '"other"' }
    await writeFile(
      join(dir, 'consumer-cases.json'),
      JSON.stringify({
        thestralui: { Field: sample, Dialog: sample, Button: sample, Drawer: sample },
        'thestralui/styling': {},
        'thestralui/field': { Field: sample },
      })
    )
    await writeFile(
      decl,
      ['Button', 'Field', 'Dialog', 'Drawer']
        .map(
          (name) =>
            'export function ' + name + '(props: { mode: "open" | "closed" }): null'
        )
        .join('\n')
    )
    const before = run()
    await writeFile(field, 'export function Field(props: { mode: string }): null')
    await writeFile(
      decl,
      [
        'export function Button(props: { mode: "open" | "closed" }): null',
        'export function Field(props: { mode: "closed" }): null',
        'export function Dialog(props: { mode: any }): null',
        'export function Drawer(props: { mode: string }): null',
      ].join('\n')
    )
    const seeded = run()
    expect(seeded.status, seeded.output).toBe(1)
    proveGateRejection(
      'api-public-contracts-consumers',
      before,
      seeded,
      /thestralui Field TS2322/
    )
    expect(seeded.output).toContain('thestralui Field TS2322')
    expect(seeded.output).toContain('thestralui Dialog TS2578')
    expect(seeded.output).toContain('thestralui Drawer TS2578')
    expect(seeded.output).toContain('thestralui/field Field TS2578')
    expect(seeded.output).not.toMatch(/new .*thestralui Button TS/)
  })
}, 120000)
