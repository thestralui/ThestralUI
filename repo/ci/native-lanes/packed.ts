import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { androidHostBuildArgs } from './android'
import {
  assertInstalledPackagesAreIsolated,
  createIsolatedCanaryManifest,
  installedPackageRealPaths,
  readJson,
  sha256File,
  type PackedArtifact,
  type PackageManifest,
} from '../../release/v3-release-dry-run-lib'

const roots = [
  '@thestralui/button',
  '@thestralui/checkbox',
  '@thestralui/switch',
  '@thestralui/config',
]
const consumer = join(import.meta.dir, '../../../tests/packed-consumers/native/device')
type Archive = Pick<PackedArtifact, 'name' | 'tarball' | 'sha256'>

export async function assertBundleArchives(
  pack: string,
  artifacts: Archive[],
  required: string[]
) {
  const names = artifacts.map((item) => item.name)
  assert(
    names.length && new Set(names).size === names.length,
    'Empty or duplicate packed artifacts'
  )
  for (const name of required) assert(names.includes(name), 'Missing packed root ' + name)
  for (const artifact of artifacts) {
    assert.equal(
      dirname(await realpath(artifact.tarball)),
      await realpath(join(pack, 'artifacts'))
    )
    assert.equal(
      await sha256File(artifact.tarball),
      artifact.sha256,
      artifact.name + ' archive digest mismatch'
    )
  }
}

async function prepare(pack: string) {
  const report = JSON.parse(await readFile(join(pack, 'g1-report.json'), 'utf8'))
  const artifacts: Archive[] = report.artifacts
  await assertBundleArchives(pack, artifacts, roots)
  const dir = join(pack, 'device-consumer')
  await mkdir(dir)
  await cp(consumer, dir, { recursive: true })
  const manifest = createIsolatedCanaryManifest(
    {
      name: 'thestralui-native-cross-platform-consumer',
      version: '1.0.0',
      main: 'index.js',
      dependencies: { expo: '58.0.14', react: '19.3.0', 'react-native': '0.88.0' },
    },
    artifacts,
    new Set(artifacts.map((item) => item.name))
  )
  const nativeVersions: Record<string, string> = {}
  if (process.env.A107 && process.env.NATIVE_CROSS_PLATFORM_LANE === 'ios') {
    // Precompiled Expo frameworks must share the native ABI of the frozen SDK graph.
    const workspace = resolve(import.meta.dir, '../../..')
    const modules = join(workspace, 'node_modules')
    const root = await readJson<{ patchedDependencies: Record<string, string> }>(
      join(workspace, 'package.json')
    )
    const patches: Record<string, string> = {}
    const nativeModules = new Set(['expo'])
    for (const name of nativeModules) {
      const dependency = await readJson<PackageManifest>(
        join(modules, name, 'package.json')
      )
      assert(dependency.version, 'Missing frozen Expo module version for ' + name)
      nativeVersions[name] = dependency.version
      for (const child of Object.keys(dependency.dependencies ?? {})) {
        if (existsSync(join(modules, child, 'expo-module.config.json')))
          nativeModules.add(child)
      }
      const key = name + '@' + dependency.version
      const patch = root.patchedDependencies[key]
      if (patch) {
        await mkdir(join(dir, dirname(patch)), { recursive: true })
        await cp(join(workspace, patch), join(dir, patch))
        patches[key] = patch
      }
    }
    manifest.overrides = { ...manifest.overrides, ...nativeVersions }
    manifest.patchedDependencies = patches
  }
  await writeFile(join(dir, 'package.json'), JSON.stringify(manifest))
  await mkdir(join(dir, 'release/evidence'), { recursive: true })
  await writeFile(
    join(dir, 'release/evidence/provenance.json'),
    JSON.stringify({ artifacts }, null, 2)
  )
  execFileSync('bun', ['install'], { cwd: dir, stdio: 'inherit' })
  for (const [name, version] of Object.entries(nativeVersions)) {
    const installed = await readJson<PackageManifest>(
      join(dir, 'node_modules', name, 'package.json')
    )
    assert.equal(installed.version, version, name + ' native SDK version')
  }
  return dir
}

async function smoke(platform: string, device: string, dir: string) {
  const env = { ...process.env, EXPO_NO_TELEMETRY: '1', RCT_METRO_PORT: '8099', CI: '1' }
  const command = (program: string, args: string[], cwd = dir) =>
    execFileSync(program, args, { env, cwd, stdio: 'inherit' })
  const output = (program: string, args: string[]) =>
    execFileSync(program, args, { env, cwd: dir, encoding: 'utf8' }).trim()
  const { artifacts }: { artifacts: Archive[] } = JSON.parse(
    await readFile(join(dir, 'release/evidence/provenance.json'), 'utf8')
  )
  await assertBundleArchives(dirname(dir), artifacts, roots)
  const installed = await installedPackageRealPaths(
    dir,
    artifacts.map((item) => item.name)
  )
  assertInstalledPackagesAreIsolated(dir, installed, process.cwd())
  const maestro = process.env.NATIVE_CROSS_PLATFORM_MAESTRO_BIN
  assert(maestro, 'Missing verified NATIVE_CROSS_PLATFORM_MAESTRO_BIN')
  const simctl = [
    'simctl',
    ...(process.env.SIM_SET ? ['--set', process.env.SIM_SET] : []),
  ]
  if (platform === 'ios') {
    const inventory: {
      devices: Record<string, { udid: string; state: string; name: string }[]>
    } = JSON.parse(output('xcrun', [...simctl, 'list', 'devices', '-j']))
    assert(
      Object.values(inventory.devices)
        .flat()
        .some(
          (item) =>
            item.udid === device &&
            item.state === 'Booted' &&
            item.name.startsWith('thestralui-')
        ),
      'Expected a dedicated booted ThestralUI simulator'
    )
  } else {
    assert.equal(platform, 'android')
    assert.match(device, /^emulator-\d+$/)
    assert.match(
      output('adb', ['-s', device, 'emu', 'avd', 'name']),
      /^thestralui-[^\n]+\r?\nOK$/
    )
  }
  command('bun', ['run', 'expo', 'prebuild', '--platform', platform, '--no-install'])
  if (platform === 'ios') {
    const derived = process.env.DERIVED_DATA || join(dir, 'build')
    command('pod', ['install'], join(dir, 'ios'))
    if (process.env.A107 && process.env.DERIVED_DATA) {
      command('bash', [
        resolve(import.meta.dir, '../../../.github/scripts/studio-ios-build.sh'),
        'Release',
        '--prepared',
        'NativeCrossPlatformConsumer',
        'id=' + device,
      ])
    } else {
      command('xcodebuild', [
        '-workspace',
        'ios/NativeCrossPlatformConsumer.xcworkspace',
        '-scheme',
        'NativeCrossPlatformConsumer',
        '-configuration',
        'Release',
        '-destination',
        'id=' + device,
        '-derivedDataPath',
        derived,
      ])
    }
    command('xcrun', [
      ...simctl,
      'install',
      device,
      join(
        derived,
        'Build/Products/Release-iphonesimulator/NativeCrossPlatformConsumer.app'
      ),
    ])
  } else {
    command(
      './gradlew',
      [':app:assembleRelease', '--no-daemon', ...androidHostBuildArgs],
      join(dir, 'android')
    )
    command('adb', [
      '-s',
      device,
      'install',
      '-r',
      'android/app/build/outputs/apk/release/app-release.apk',
    ])
  }
  for (const name of ['WarmUp', 'Button', 'Checkbox', 'Switch']) {
    command(maestro, ['--device', device, 'test', join(dir, 'flows', name + '.yaml')])
  }
  console.log('Packed native smoke passed on ' + device)
}

if (import.meta.main) {
  const [action, arg, path] = process.argv.slice(2)
  if (action === 'prepare') console.log(await prepare(resolve(arg)))
  else {
    assert(
      action && arg && path,
      'Usage: packed.ts prepare <pack-dir> | ios|android <device> <consumer-dir>'
    )
    await smoke(action, arg, resolve(path))
  }
}
