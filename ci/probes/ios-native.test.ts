import { expect, test } from 'bun:test'
import { spawnSync, type SpawnSyncReturns } from 'node:child_process'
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
import { basename, join } from 'node:path'
import ts from 'typescript-api'
import {
  assertCleanData,
  assertDevice,
  assertInstalledBundle,
  assertToolchain,
  setProfile,
} from '../../repo/ci/native-lanes/ios'

function exerciseCompilerFixtures(
  mode: string,
  verify: (child: SpawnSyncReturns<string>, dir: string) => void
) {
  const scratch = mkdtempSync(join(tmpdir(), 'native-compiler-test-'))
  const root = join(scratch, 'apps/harness')
  const dir = join(root, 'src/usecases')
  const cli = join(scratch, 'code/core/cli/dist')
  const runner = join(import.meta.dir, '../../tests/e2e/native/compiler-fixtures.js')
  try {
    mkdirSync(cli, { recursive: true })
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'CompilerExtraction.tsx'), 'original')
    const lowered =
      '<__ThestralUIStableText42 testID="compiler-theme-name">Theme</__ThestralUIStableText42>'
    writeFileSync(
      join(cli, 'index.cjs'),
      `const fs = require('node:fs')
       const out = process.argv[process.argv.indexOf('--output') + 1]
       const staging = require('node:path').join(out, 'CompilerExtraction.tsx')
       fs.writeFileSync('fixture-path', staging)
       fs.writeFileSync(staging, process.env.UNCOMPILED ? 'original' : ${JSON.stringify(lowered)})`
    )
    // The real runner prewarms once, then may run several independent setups
    // against the same Metro graph. Keep using its first resolved path.
    const run = `
      const assert = require('node:assert/strict')
      const fs = require('node:fs')
      const path = require('node:path')
      const { spawn } = require('node:child_process')
      const { once } = require('node:events')
      const runner = ${JSON.stringify(runner)}
      const fixtures = require(runner)
      const root = process.cwd()
      const mode = process.argv[1]
      const legacy = 'src/usecases/CompilerExtraction.native.tsx'
      if (mode === 'legacy')
        fs.writeFileSync(legacy, 'function __ThestralUINativeStyle319() { return {} }\\nexport function CompilerExtraction() {}')
      if (mode === 'foreign') fs.writeFileSync(legacy, 'user source')

      const registry = path.join(root, 'src/usecases/index.native.ts')
      const context = { originModulePath: registry, resolveRequest: (_, name) => name }
      const metro = fixtures.metroCompilerFixtures(root)
      const file = metro.resolveRequest(context, './CompilerExtraction', 'ios')
      const expected = ${JSON.stringify(lowered.replace('">Theme', '" accessibilityLabel="compiler-extracted">Theme'))}
      assert.equal(fs.readFileSync(file, 'utf8'), expected, 'prewarmed source instead of CLI output')
      assert(file.startsWith(metro.directory + path.sep))
      assert(!file.startsWith(root + path.sep))
      assert.equal(metro.resolveRequest(context, './CompilerExtraction', 'web'), undefined)
      const generated = { originModulePath: file, resolveRequest: ctx => ctx.originModulePath }
      assert.equal(metro.resolveRequest(generated, '../components/Button', 'ios'), path.join(root, legacy))

      async function setup(signal) {
        const script = 'require(process.argv[1]).buildCompilerFixturesForSelectedTests(process.cwd()); if(process.argv[2]) process.kill(process.pid, process.argv[2])'
        const child = spawn(process.execPath, ['-e', script, runner, signal || ''], {stdio: 'inherit'})
        const [code, stopped] = await once(child, 'exit')
        assert.equal(stopped || code, signal || 0)
      }
      async function exercise() {
        if (mode.startsWith('owner-')) await setup(mode.slice('owner-'.length))
        fs.writeFileSync(file, 'stale')
        if (mode === 'concurrent') await Promise.all([setup(), setup()])
        else fixtures.buildCompilerFixturesForSelectedTests(root)
        assert.equal(fs.readFileSync(file, 'utf8'), expected)
        assert.equal(metro.resolveRequest(context, './CompilerExtraction', 'android'), file)
        assert.deepEqual(fs.readdirSync(metro.directory), [path.basename(file)])
        if (mode === 'foreign') assert.equal(fs.readFileSync(legacy, 'utf8'), 'user source')
        else assert(!fs.existsSync(legacy), 'in-source fixture during setup')
        process.env.UNCOMPILED = '1'
        assert.throws(() => fixtures.buildCompilerFixturesForSelectedTests(root), /theme label was not lowered/)
        assert.equal(fs.readFileSync(file, 'utf8'), expected, 'bad output replaced a valid build')
        if (mode === 'exit') return
        if (mode.startsWith('SIG')) process.kill(process.pid, mode)
        console.log('cleanup complete')
      }
      exercise().catch(error => { console.error(error); process.exitCode = 1 })
    `
    const child = spawnSync('node', ['-e', run, mode], {
      cwd: root,
      env: {
        ...process.env,
        TMPDIR: scratch,
        THESTRALUI_DETOX_TEST_FILES: 'CompilerExtraction.test.ts',
      },
      encoding: 'utf8',
      timeout: 4000,
    })
    verify(child, dir)
    expect(existsSync(readFileSync(join(root, 'fixture-path'), 'utf8'))).toBe(false)
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

test.each(['teardown', 'exit', 'SIGTERM', 'SIGINT', 'SIGHUP', 'SIGKILL'] as const)(
  'the generated native sibling is cleaned up on %s',
  (mode) => {
    exerciseCompilerFixtures(mode, (child, dir) => {
      expect(child.signal ?? child.status, child.stderr).toBe(
        mode === 'teardown' || mode === 'exit' ? 0 : mode
      )
      if (mode === 'teardown') expect(child.stdout).toContain('cleanup complete')
      expect(readdirSync(dir)).toEqual(['CompilerExtraction.tsx'])
    })
  }
)

test.each(['legacy', 'foreign', 'owner-SIGTERM', 'owner-SIGKILL', 'concurrent'] as const)(
  'native compiler setup can reuse the checkout after %s',
  (mode) => {
    exerciseCompilerFixtures(mode, (child, dir) => {
      expect(child.signal ?? child.status, child.stderr).toBe(0)
      expect(child.stdout).toContain('cleanup complete')
      if (mode === 'foreign') {
        expect(readFileSync(join(dir, 'CompilerExtraction.native.tsx'), 'utf8')).toBe(
          'user source'
        )
      } else {
        expect(readdirSync(dir)).toEqual(['CompilerExtraction.tsx'])
      }
    })
  }
)

test('the type check reads the authored fixture and excludes only its generated sibling', () => {
  const root = mkdtempSync(join(tmpdir(), 'native-compiler-types-'))
  const dir = join(root, 'src/usecases')
  const source = join(dir, 'CompilerExtraction.tsx')
  const native = join(dir, 'CompilerExtraction.native.tsx')
  const sibling = join(dir, 'CompilerTernaryActive.native.tsx')
  try {
    mkdirSync(dir, { recursive: true })
    writeFileSync(source, 'original')
    writeFileSync(sibling, 'checked in')
    writeFileSync(native, 'compiled')
    const config = readFileSync(
      join(import.meta.dir, '../../apps/harness/tsconfig.json'),
      'utf8'
    )
    const { exclude } = JSON.parse(config)
    const { fileNames } = ts.parseJsonConfigFileContent({ exclude }, ts.sys, root)
    expect(fileNames).toContain(source)
    expect(fileNames).toContain(sibling)
    expect(fileNames).not.toContain(native)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('embedded builds restore edited and absent fixture sources on success and failure', () => {
  const {
    metroCompilerFixtures,
    withEmbeddedCompilerFixturesSync,
  } = require('../../tests/e2e/native/compiler-fixtures')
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
      let output = ''
      const generate = (
        fixtures: { nativeFile: string }[],
        _root: string,
        destination: string
      ) => {
        output = destination
        for (const fixture of fixtures)
          writeFileSync(join(destination, basename(fixture.nativeFile)), 'compiled')
        if (failure === 'generate') throw Error('compiler failed')
      }
      const bundle = (env: Record<string, string>) => {
        expect(env.THESTRALUI_EMBEDDED_FIXTURES).toBe(output)
        const metro = metroCompilerFixtures(root, env.THESTRALUI_EMBEDDED_FIXTURES)
        const source = join(root, 'src/usecases')
        const dir = metro.directory
        expect(readFileSync(join(dir, third), 'utf8')).toBe('compiled')
        for (const name of [...originals, third]) {
          const file = join(output, name)
          expect(readFileSync(file, 'utf8')).toBe('compiled')
          for (const platform of ['ios', 'android']) {
            const request = './' + basename(name, '.native.tsx')
            const context = {
              originModulePath: join(source, 'index.native.ts'),
              resolveRequest: (_context: unknown, path: string) => path,
            }
            expect(metro.resolveRequest(context, request, platform)).toBe(file)
          }
        }
        for (const name of originals)
          expect(readFileSync(join(source, name), 'utf8')).toBe('original ' + name)
        expect(existsSync(join(source, third))).toBe(false)
        if (failure === 'bundle') throw Error('bundle failed')
      }
      const run = () => withEmbeddedCompilerFixturesSync(bundle, root, generate)
      if (failure === 'none') run()
      else expect(run).toThrow(failure === 'bundle' ? 'bundle failed' : 'compiler failed')
      expect(existsSync(output)).toBe(false)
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
