import { expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

test('a shipped translation must contain every English message and its named placeholders', async () => {
  const name = 'message-catalog'
  const root = await mkdtemp(join(tmpdir(), 'message-catalog-'))
  const dir = 'packages/ui/src/behaviors/messages'
  try {
    await cp(dir, join(root, dir), { recursive: true })
    const gates = join(root, 'ci/probes')
    await mkdir(gates, { recursive: true })
    await symlink(
      join(import.meta.dir, name + '.gate.ts'),
      join(gates, name + '.gate.ts')
    )
    const clean = runFixtureGate(root, [name])
    expect(clean.status, clean.output).toBe(0)
    await writeFile(
      join(root, dir, 'fr.ts'),
      `import en from './en'
      const { 'toast.close': removed, ...translated } = en
      export default { ...translated, 'slider.value': 'Valeur {index} sur {count}' }
    `
    )
    const seeded = runFixtureGate(root, [name])
    expect(seeded.status, seeded.output).toBe(1)
    proveGateRejection(name, clean, seeded, /\[missing-message\] toast\.close/)
    expect(seeded.output).toContain('[missing-message] toast.close')
    expect(seeded.output).toContain('[message-placeholders] slider.value')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
