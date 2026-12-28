import { test } from 'bun:test'
import { appendFile, cp, mkdir, symlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'

test('the native timing gate rejects a probe that changed without remeasuring', async () => {
  const name = 'native-timing'
  await withGateFixture('repo/ci/probes/fixtures/source', name, async (root) => {
    // the probe hashes cover these files, so the fixture carries its own copies
    for (const entry of [
      'tests/perf/android-timing',
      'tests/e2e/native/android-profiles.json',
      'tests/perf/native-timing',
      '.github/scripts/studio-native-timing-budgets-inventory',
      'repo/ci/baselines/native-timing.json',
    ]) {
      await mkdir(join(root, entry, '..'), { recursive: true })
      await cp(resolve(entry), join(root, entry), { recursive: true })
    }
    await symlink(resolve('node_modules'), join(root, 'node_modules'))
    // offline mode: no evidence directory and no base ref, as in a plain checkout
    const {
      NATIVE_TIMING_BUDGETS_BASE_REF: _base,
      NATIVE_TIMING_BUDGETS_EVIDENCE_DIR: _evidence,
      ...env
    } = process.env
    const before = runFixtureGate(root, [name], env)
    await appendFile(
      join(root, 'tests/perf/android-timing/FrameFixture.tsx'),
      '\n// edited\n'
    )
    const after = runFixtureGate(root, [name], env)
    proveGateRejection(name, before, after, /Probe blob mismatch: remeasure/)
  })
}, 60_000)
