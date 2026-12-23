import { expect, test } from 'bun:test'
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

test('the behaviour CLI rejects a confirmation that no longer publishes its receipt', async () => {
  const repo = resolve(import.meta.dir, '../..')
  const root = await mkdtemp(join(tmpdir(), 'thestralui-behaviour-'))
  try {
    await mkdir(join(root, 'scripts'))
    await cp(
      join(repo, 'code/ui/components-test'),
      join(root, 'code/ui/components-test'),
      {
        recursive: true,
        filter: (file) => !file.endsWith('/node_modules'),
      }
    )
    for (const path of [
      'node_modules',
      'tsconfig.json',
      'scripts/gates',
      'code/packages',
      'code/core',
      ...(await readdir(join(repo, 'code/ui')))
        .filter((dir) => dir !== 'components-test')
        .map((dir) => 'code/ui/' + dir),
    ]) {
      await symlink(join(repo, path), join(root, path))
    }
    const screen = 'code/test-app/src/usecases/CombinedFormScreen.tsx'
    const fixture = join(root, screen)
    await mkdir(join(root, 'code/test-app/src/usecases'), { recursive: true })
    await cp(join(repo, screen), fixture)
    for (const path of [
      'scenarios',
      'src/usecases/NativeCrossPlatformScenarios.tsx',
      'tsconfig.json',
    ]) {
      await symlink(join(repo, 'code/test-app', path), join(root, 'code/test-app', path))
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
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 180_000)
