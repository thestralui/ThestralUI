import { expect, test } from 'bun:test'
import { cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { withComponentFixture } from './component-fixture'
import { proveGateRejection, runFixtureGate } from './self-test'

test('the behaviour CLI rejects a confirmation that no longer publishes its receipt', async () => {
  const repo = resolve(import.meta.dir, '../../..')
  await withComponentFixture('behaviour', async (root) => {
    const screen = 'apps/harness/src/usecases/CombinedFormScreen.tsx'
    const fixture = join(root, screen)
    await mkdir(join(root, 'apps/harness/src/usecases'), { recursive: true })
    await cp(join(repo, screen), fixture)
    await mkdir(join(root, 'tests/support'), { recursive: true })
    for (const path of [
      'tests/support/scenarios',
      'apps/harness/src/usecases/NativeCrossPlatformScenarios.tsx',
      'apps/harness/tsconfig.json',
    ]) {
      await symlink(join(repo, path), join(root, path))
    }
    const rendererEnv = { ...process.env, BROWSER_BEHAVIOUR_PROJECT: '' }
    const clean = runFixtureGate(root, ['behaviour'], rendererEnv)
    expect(clean.status, clean.output).toBe(0)

    const source = await readFile(fixture, 'utf8')
    const receipt = "toast('Preferences saved', { toasterId: 'settings' })"
    expect(source).toContain(receipt)
    await writeFile(fixture, source.replace(receipt, ''))
    const seeded = runFixtureGate(root, ['behaviour'], rendererEnv)
    expect(seeded.status, seeded.output).toBe(1)
    expect(seeded.output).toContain('confirmation must publish the save receipt')
    expect(seeded.output).toContain('FAIL behaviour')
    proveGateRejection(
      'behaviour',
      clean,
      seeded,
      /confirmation must publish the save receipt/
    )
  })
}, 180_000)
