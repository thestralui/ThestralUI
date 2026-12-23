import { expect, test } from 'bun:test'
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  assertCleanData,
  assertDevice,
  assertInstalledBundle,
  assertToolchain,
  setProfile,
} from '../native-lanes/ios'

test('embedded builds restore edited and absent fixture sources on success and failure', () => {
  const {
    withEmbeddedCompilerFixturesSync,
  } = require('../../code/test-app/e2e/compiler-fixtures')
  const root = mkdtempSync(
    join(tmpdir(), 'thestralui-native-cross-platform-fixture-test-')
  )
  const dir = join(root, 'src/usecases')
  mkdirSync(dir, { recursive: true })
  const originals = ['CompilerExtraction.native.tsx', 'CompilerTernaryActive.native.tsx']
  const third = 'NativeRegistryCorrectnessCase.native.tsx'
  try {
    for (const name of originals) writeFileSync(join(dir, name), 'original ' + name)
    for (const failure of ['generate', 'bundle', 'none']) {
      const generate = (fixtures: { nativeFile: string }[]) => {
        for (const fixture of fixtures)
          writeFileSync(join(root, fixture.nativeFile), 'compiled')
        if (failure === 'generate') throw Error('compiler failed')
      }
      const bundle = () => {
        expect(readFileSync(join(dir, third), 'utf8')).toBe('compiled')
        if (failure === 'bundle') throw Error('bundle failed')
      }
      const run = () => withEmbeddedCompilerFixturesSync(bundle, root, generate)
      if (failure === 'none') run()
      else expect(run).toThrow(failure === 'bundle' ? 'bundle failed' : 'compiler failed')
      for (const name of originals)
        expect(readFileSync(join(dir, name), 'utf8')).toBe('original ' + name)
      expect(existsSync(join(dir, third))).toBe(false)
      expect(readdirSync(dir).sort()).toEqual([...originals].sort())
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('iPhone qualification rejects a different runtime, model, device or boot state', () => {
  const phone = {
    udid: 'owned',
    name: 'thestralui-native-cross-platform-seed',
    state: 'Booted',
    deviceTypeIdentifier: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17',
    isAvailable: true,
  }
  const inventory = (device = phone, version = '26-3') => ({
    devices: { ['com.apple.CoreSimulator.SimRuntime.iOS-' + version]: [device] },
  })
  const inspect = (list: ReturnType<typeof inventory>) =>
    assertDevice(list, 'owned', 'thestralui-native-cross-platform-seed', 'Booted')
  inspect(inventory())
  for (const change of [
    { name: 'personal iPhone' },
    { state: 'Shutdown' },
    { udid: 'other' },
    { isAvailable: false },
    { deviceTypeIdentifier: 'other model' },
  ]) {
    expect(() => inspect(inventory({ ...phone, ...change }))).toThrow()
  }
  expect(() => inspect(inventory(phone, '27-0'))).toThrow()
})

test('profile writes must read back both requested values', () => {
  for (const stale of ['appearance', 'content_size']) {
    const control = (_action: string, _phone: string, setting: string) =>
      setting === stale
        ? 'stale'
        : setting === 'appearance'
          ? 'dark'
          : 'accessibility-extra-extra-extra-large'
    expect(() =>
      setProfile(control, 'owned', 'dark', 'accessibility-extra-extra-extra-large')
    ).toThrow()
  }
})

test('toolchain qualification rejects Xcode drift and local or lockfile CocoaPods drift', () => {
  const verify = (
    xcode = 'Xcode 26.3\nBuild version 17C529',
    pod = '1.16.2',
    lock = 'COCOAPODS: 1.16.2'
  ) => assertToolchain(xcode, pod, lock)
  verify()
  for (const args of [
    ['Xcode 27.0'],
    [undefined, '1.16.1'],
    [undefined, undefined, 'COCOAPODS: 1.16.1'],
  ]) {
    expect(() => verify(args[0], args[1], args[2])).toThrow()
  }
})

test('changed installed bundle and retained application documents fail qualification', async () => {
  const root = mkdtempSync(
    join(tmpdir(), 'thestralui-native-cross-platform-ios-fixture-')
  )
  try {
    for (const dir of ['candidate', 'installed', 'Documents']) mkdirSync(join(root, dir))
    const candidate = join(root, 'candidate/main.jsbundle')
    const installed = join(root, 'installed/main.jsbundle')
    writeFileSync(candidate, 'first build')
    writeFileSync(installed, 'first build')
    await assertInstalledBundle(candidate, installed)
    writeFileSync(installed, 'another build')
    await expect(assertInstalledBundle(candidate, installed)).rejects.toThrow(/bundle/)
    assertCleanData(root)
    writeFileSync(join(root, 'Documents/previous'), 'stale data')
    expect(() => assertCleanData(root)).toThrow(/Documents/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
