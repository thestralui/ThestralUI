import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, mkdir, symlink, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  checkFlow,
  devices,
  journeys,
  readRoster,
  requireProfileOwner,
  requireExecuted,
  verifyParity,
} from '../native-lanes/contracts'
import { verifyMaestroArchive } from '../native-lanes/maestro'
import { proveGateRejection, runCanaryProbe, runFixtureGate } from './self-test'
import { assertBundleArchives } from '../native-lanes/packed'
import { sha256File } from '../../release/v3-release-dry-run-lib'
import {
  checkRipple,
  keyboardShown,
} from '../../../tests/e2e/native/native-cross-platform/interaction'

test('Maestro rejects a changed selector, malformed flow and wrong app', async () => {
  const fixture = (id: string) =>
    'appId: example.app\n---\n- assertVisible:\n    id: ' + id
  const ids = new Set(['save'])
  const run = (id: string) =>
    runCanaryProbe(() => checkFlow(fixture(id), 'example.app', ids))
  proveGateRejection(
    'native-lanes',
    await run('save'),
    await run('removed'),
    /Unknown testID removed/
  )

  expect(checkFlow(fixture('save'), 'example.app', ids)).toEqual([])
  expect(checkFlow(fixture('removed'), 'example.app', ids)).toContain(
    'Unknown testID removed'
  )
  expect(() => checkFlow(fixture('save') + '\n  [', 'example.app', ids)).toThrow()
  expect(checkFlow(fixture('save'), 'another.app', ids).length).toBeGreaterThan(0)
})

test('profile protection fails when its owner is removed or overridden', () => {
  const file = 'tests/e2e/native/android-profiles.json'
  const owned = '/' + file + ' @thestralui/maintainers'
  requireProfileOwner(owned, file)
  for (const policy of ['', owned + '\n/' + file + ' @someone', owned + '\n* @someone']) {
    expect(() => requireProfileOwner(policy, file)).toThrow(/owner/)
  }
})

test('cross-platform parity requires exactly one passed result for every selected scenario', () => {
  const fixture = (title: string, status = 'passed') => ({ title, status })
  const assertRoster = (results: ReturnType<typeof fixture>[]) =>
    requireExecuted(['button.save', 'checkbox.check'], results)
  assertRoster([fixture('button.save'), fixture('checkbox.check')])
  for (const results of [
    [fixture('button.save')],
    [fixture('button.save'), fixture('checkbox.check', 'pending')],
    [fixture('button.save'), fixture('checkbox.check'), fixture('checkbox.check')],
    [fixture('button.save'), fixture('checkbox.check'), fixture('unregistered')],
  ])
    expect(() => assertRoster(results)).toThrow()
})

test('rejects changed package bytes and missing packed roots', async () => {
  const root = await mkdtemp(
    join(tmpdir(), 'thestralui-native-cross-platform-provenance-')
  )
  try {
    await mkdir(join(root, 'artifacts'))
    const tarball = join(root, 'artifacts/button.tgz')
    await writeFile(tarball, 'candidate')
    await expect(verifyMaestroArchive(tarball)).rejects.toThrow(
      /Maestro archive digest mismatch/
    )
    const artifacts = [
      { name: '@thestralui/button', tarball, sha256: await sha256File(tarball) },
    ]
    await assertBundleArchives(root, artifacts, ['@thestralui/button'])
    await expect(
      assertBundleArchives(root, artifacts, ['@thestralui/checkbox'])
    ).rejects.toThrow()
    await writeFile(tarball, 'other candidate')
    await expect(
      assertBundleArchives(root, artifacts, ['@thestralui/button'])
    ).rejects.toThrow(/digest/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('full device qualification rejects an omitted packed consumer before boot', async () => {
  const evidence = await mkdtemp(
    join(tmpdir(), 'thestralui-native-cross-platform-missing-consumer-')
  )
  try {
    for (const args of [
      ['repo/ci/native-lanes/ios.ts', evidence],
      ['repo/ci/native-lanes/android.ts', 'standard', evidence],
    ]) {
      const result = spawnSync(process.execPath, args, {
        env: { ...process.env, NATIVE_CROSS_PLATFORM_PACKED_CONSUMER: '', PATH: '' },
        encoding: 'utf8',
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'Supply the prepared NATIVE_CROSS_PLATFORM_PACKED_CONSUMER'
      )
    }
  } finally {
    await rm(evidence, { recursive: true, force: true })
  }
})

test('missing device, journey, or substituted profile evidence fails the matrix', async () => {
  const root = process.cwd()
  const evidence = await mkdtemp(
    join(tmpdir(), 'thestralui-native-cross-platform-matrix-')
  )
  const report = (name: string, ids: string[]) =>
    JSON.stringify({
      success: true,
      testResults: [
        {
          name: '/tests/e2e/native/' + name,
          assertionResults: ids.map((title) => ({ title, status: 'passed' })),
        },
      ],
    })
  try {
    for (const profile of devices) {
      const dir = join(evidence, profile)
      await mkdir(dir)
      const data =
        profile === 'ios'
          ? {
              device: {
                name: 'thestralui-test',
                deviceTypeIdentifier: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17',
              },
            }
          : { id: profile, name: 'thestralui-' + profile + '-seed' }
      await writeFile(join(dir, 'device.json'), JSON.stringify(data))
      await writeFile(
        join(dir, 'detox.json'),
        report('NativeCrossPlatformScenarios.native-cross-platform.ts', readRoster(root))
      )
      for (const journey of journeys)
        await writeFile(
          join(dir, journey + '.json'),
          report('NativeCrossPlatformAppearance.native-cross-platform.ts', [journey])
        )
    }
    verifyParity(root, evidence)
    const first = join(evidence, 'standard/device.json')
    const second = join(evidence, 'low-end/device.json')
    await cp(first, second)
    expect(() => verifyParity(root, evidence)).toThrow(/another Android profile/)
    await rm(join(evidence, 'ios/appearance-dark.json'))
    expect(() => verifyParity(root, evidence)).toThrow(/appearance-dark/)
    await rm(join(evidence, 'ios'), { recursive: true })
    expect(() => verifyParity(root, evidence)).toThrow(/device.json/)
  } finally {
    await rm(evidence, { recursive: true, force: true })
  }
})

test('the gate runner rejects a stale Maestro selector in a temporary source tree', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'thestralui-native-cross-platform-flow-'))
  try {
    for (const dir of [
      '.github',
      'apps',
      'tests',
      'repo/ci/probes',
      'repo/ci/native-lanes',
    ])
      await mkdir(join(fixture, dir), { recursive: true })
    await writeFile(
      join(fixture, '.github/CODEOWNERS'),
      [
        '/tests/e2e/native/android-profiles.json',
        '/repo/ci/native-lanes/ios.ts',
        '/repo/ci/native-lanes/android.ts',
      ]
        .map((file) => file + ' @thestralui/maintainers')
        .join('\n') + '\n'
    )
    for (const path of [
      'apps/harness',
      'tests/e2e',
      'tests/support',
      'repo/ci/probes/native-lanes.gate.ts',
    ]) {
      await symlink(join(process.cwd(), path), join(fixture, path))
    }
    const consumer = 'tests/packed-consumers/native/device'
    await cp(consumer, join(fixture, consumer), { recursive: true })
    await writeFile(
      join(fixture, consumer, 'flows/Button.yaml'),
      'appId: com.thestralui.nativecrossplatformconsumer\n---\n- tapOn:\n    id: removed-button\n'
    )
    const result = runFixtureGate(fixture, ['native-lanes'])
    expect(result.status).toBe(1)
    expect(result.output).toMatch(/Unknown testID removed-button/)
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
})

test('Android pixel and keyboard canaries reject invisible, leaking and stuck presses', () => {
  checkRipple(20, 3, 9)
  for (const sample of [
    [19, 0, 0],
    [20, 4, 0],
    [20, 0, 10],
  ]) {
    expect(() => checkRipple(sample[0], sample[1], sample[2])).toThrow(/ripple/)
  }
  expect(keyboardShown('mInputShown=true')).toBe(true)
  expect(keyboardShown('mInputShown=false')).toBe(false)
  expect(() => keyboardShown('unrecognized')).toThrow(/visibility/)
})
