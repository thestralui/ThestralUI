import { expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import profiles from '../../../tests/e2e/native/android-profiles.json'
import {
  assertAcceleration,
  assertAndroidJava,
  assertAndroidProfiles,
  assertBundle,
  assertHardware,
  probeKvm,
} from './android'

test('P-07 rejects missing and duplicate Android profiles', () => {
  assertAndroidProfiles(profiles)
  expect(() => assertAndroidProfiles(profiles.slice(0, 1))).toThrow(
    /both Android profiles/
  )
  expect(() => assertAndroidProfiles([profiles[0], profiles[0]])).toThrow(
    /both Android profiles/
  )
})
test('P-06 and P-29 reject the wrong JDK or unusable hardware acceleration', () => {
  const jdk = 'java.version = 17.0.17\nos.arch = aarch64\n'
  assertAndroidJava(jdk, 'arm64')
  expect(() => assertAndroidJava(jdk.replace('17.0', '21.0'), 'arm64')).toThrow(/Java 17/)
  expect(() => assertAndroidJava(jdk, 'x64')).toThrow(/architecture/)
  for (const [platform, name] of [
    ['darwin', 'Hypervisor.Framework'],
    ['linux', 'KVM is installed and usable'],
  ]) {
    const hardware = 'accel:\n0\n' + name + '\naccel'
    assertAcceleration(hardware, platform)
    expect(() =>
      assertAcceleration(hardware.replace('\n0\n', '\n1\n'), platform)
    ).toThrow(/unavailable/)
  }
})
test('P-08 rejects foreign devices and hardware drift before app installation', () => {
  const p = profiles[1]
  const name = 'thestralui-low-end-test'
  const actual = {
    name,
    serial: 'emulator-5554',
    size: 'Physical size: 720x1600',
    density: 'Physical density: 320',
    cpu: '0-1',
    meminfo: 'MemTotal: 2000000 kB',
    heap: '128m',
    fingerprint: 'google/test',
    abi: 'arm64-v8a',
  }
  assertHardware(p, name, actual, actual.abi)
  for (const change of [
    { serial: 'phone' },
    { name: 'someone-else' },
    { size: 'Physical size: 1x2' },
    { density: 'Physical density: 420' },
    { cpu: '0-3' },
    { meminfo: 'MemTotal: 800000 kB' },
    { heap: '256m' },
    { fingerprint: '' },
    { abi: 'x86_64' },
  ]) {
    expect(() => assertHardware(p, name, { ...actual, ...change }, actual.abi)).toThrow()
  }
})
test('P-03 rejects stale packaged and installed JS assets', () => {
  const dir = mkdtempSync(join(tmpdir(), 'thestralui-bundle-'))
  try {
    const fresh = Buffer.from('candidate bundle')
    const file = join(dir, 'index.android.bundle')
    writeFileSync(file, fresh)
    expect(assertBundle(fresh, fresh, readFileSync(file))).toHaveLength(64)
    writeFileSync(file, 'previous release')
    expect(() => assertBundle(fresh, readFileSync(file), fresh)).toThrow(/APK bundle/)
    expect(() => assertBundle(fresh, fresh, readFileSync(file))).toThrow(
      /Installed bundle/
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('P-29 rejects a file that cannot create a KVM VM', () => {
  expect(() => probeKvm('/dev/null')).toThrow()
})
