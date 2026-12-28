import { expect, test } from 'bun:test'
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

async function seedBrowserCase(
  gate: string,
  fixture: string,
  from: string,
  to: string,
  diagnostic: RegExp
) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-i18n-seed-'))
  try {
    const gates = join(root, 'repo/ci/probes')
    await cp(join(import.meta.dir, 'i18n'), join(gates, 'i18n'), { recursive: true })
    await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir')
    const cases = 'apps/harness/src/usecases'
    await mkdir(join(root, cases), { recursive: true })
    const screen = join(cases, 'CombinedFormScreen.tsx')
    await copyFile(resolve(screen), join(root, screen))
    const file = gate + '.gate.ts'
    await symlink(join(import.meta.dir, file), join(gates, file))
    const path = join(gates, 'i18n', fixture)
    const clean = await readFile(path, 'utf8')
    expect(clean).toContain(from)
    const before = runFixtureGate(root, [gate])
    await writeFile(path, clean.replace(from, to))
    const seeded = runFixtureGate(root, [gate])
    expect(seeded.status, seeded.output).toBe(1)
    expect(seeded.output).toMatch(diagnostic)
    proveGateRejection(gate, before, seeded, diagnostic)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('T-41 rejects LTR key handling in an RTL roving group', async () => {
  await seedBrowserCase(
    'rtl-keyboard',
    'RtlKeyboardCase.tsx',
    "const dir = 'rtl'",
    "const dir = 'ltr'",
    /Error: RTL ArrowRight focuses the preceding roving item/
  )
}, 180_000)

test('T-42 rejects a row that exceeds the localized viewport', async () => {
  await seedBrowserCase(
    'i18n-reflow',
    'ReflowCase.tsx',
    'data-testid="localized-row"',
    'data-testid="localized-row" minWidth={900}',
    /Error: localized page overflows horizontally/
  )
}, 180_000)
