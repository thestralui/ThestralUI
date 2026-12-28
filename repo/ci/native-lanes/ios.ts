import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { checkJava } from './android'
import { journeys } from './contracts'
import { sha256File } from '../../release/v3-release-dry-run-lib'

const {
  withEmbeddedCompilerFixturesSync,
} = require('../../../tests/e2e/native/compiler-fixtures')
const runtime = 'com.apple.CoreSimulator.SimRuntime.iOS-26-3'
const model = 'com.apple.CoreSimulator.SimDeviceType.iPhone-17'
const testApp = resolve(import.meta.dir, '../../../apps/harness')
const bundleId = JSON.parse(readFileSync(join(testApp, 'app.json'), 'utf8')).expo.ios
  .bundleIdentifier as string
type Sim = (...args: string[]) => string
type Phone = {
  udid: string
  name: string
  deviceTypeIdentifier: string
  isAvailable: boolean
  state: string
}

export function assertDevice(
  inventory: { devices: Record<string, Phone[]> },
  udid: string,
  name: string,
  state: string
) {
  const device = inventory.devices[runtime]?.find((phone) => phone.udid === udid)
  assert(
    device?.isAvailable && device.name === name && name.startsWith('thestralui-'),
    'Dedicated iPhone unavailable'
  )
  assert.equal(device.deviceTypeIdentifier, model, 'Incorrect iPhone model')
  assert.equal(device.state, state, 'Incorrect iPhone boot state')
  return device
}

export function assertToolchain(xcode: string, pods: string, lock: string) {
  assert.equal(xcode.split('\n')[0], 'Xcode 26.3', 'Incorrect Xcode version')
  assert.equal(pods, '1.16.2', 'Incorrect CocoaPods version')
  assert.equal(
    /^COCOAPODS: (\S+)$/m.exec(lock)?.[1],
    pods,
    'CocoaPods differs from Podfile.lock'
  )
}

export function setProfile(sim: Sim, udid: string, appearance: string, size: string) {
  sim('ui', udid, 'appearance', appearance)
  sim('ui', udid, 'content_size', size)
  assert.equal(sim('ui', udid, 'appearance'), appearance, 'Appearance read-back mismatch')
  assert.equal(sim('ui', udid, 'content_size'), size, 'Text size read-back mismatch')
}

export function assertCleanData(container: string) {
  const entries = readdirSync(container)
  assert.deepEqual(
    entries.includes('Documents') ? readdirSync(join(container, 'Documents')) : [],
    [],
    'Documents retained data after reinstall'
  )
}

export async function assertInstalledBundle(candidate: string, installed: string) {
  const [built, observed] = await Promise.all([
    sha256File(candidate),
    sha256File(installed),
  ])
  assert.equal(observed, built, 'Installed JS bundle differs from the release build')
  return built
}

async function qualify(evidence: string) {
  const packed = process.env.NATIVE_CROSS_PLATFORM_PACKED_CONSUMER
  assert(
    packed,
    'Supply the prepared NATIVE_CROSS_PLATFORM_PACKED_CONSUMER for the native smoke'
  )
  const java = checkJava('arm64')
  const maestro = process.env.NATIVE_CROSS_PLATFORM_MAESTRO_BIN
  assert(maestro, 'Supply the verified NATIVE_CROSS_PLATFORM_MAESTRO_BIN')
  const reports = join(resolve(evidence), 'ios')
  mkdirSync(reports, { recursive: true })
  for (const file of ['detox', 'device', ...journeys])
    rmSync(join(reports, file + '.json'), { force: true })
  const scratch = mkdtempSync(
    join(tmpdir(), 'thestralui-native-cross-platform-ios-build-')
  )
  const derived = process.env.DERIVED_DATA || scratch
  const env = {
    ...process.env,
    EXPO_NO_TELEMETRY: '1',
    CI: '1',
    COCOAPODS_DISABLE_STATS: 'true',
    DETOX_METRO_PORT: '8099',
    RCT_METRO_PORT: '8099',
    RCT_NO_LAUNCH_PACKAGER: '1',
  }
  const run = (cmd: string, args: string[], extra?: Record<string, string>) =>
    execFileSync(cmd, args, { cwd: testApp, env: { ...env, ...extra }, stdio: 'inherit' })
  const output = (cmd: string, args: string[]) =>
    execFileSync(cmd, args, { cwd: testApp, env, encoding: 'utf8' }).trim()
  const simSet = process.env.SIM_SET ? ['--set', process.env.SIM_SET] : []
  const sim: Sim = (...args) => output('xcrun', ['simctl', ...simSet, ...args])
  const name = 'thestralui-native-cross-platform-' + randomUUID()
  let udid: string | undefined
  const ios = join(testApp, 'ios')
  const generated = !existsSync(ios)
  const maestroHome = join(scratch, 'maestro-home')
  mkdirSync(maestroHome)
  const maestroEnv = {
    JAVA_TOOL_OPTIONS: [
      process.env.JAVA_TOOL_OPTIONS,
      '-Duser.home="' + maestroHome + '"',
    ]
      .filter(Boolean)
      .join(' '),
    MAESTRO_CLI_NO_ANALYTICS: '1',
  }
  const flow =
    '../../tests/e2e/maestro/harness/.maestro/flows/native-cross-platform-appearance.yaml'
  const app = join(
    derived,
    'Build/Products/Release-iphonesimulator/thestraluitestapp.app'
  )
  try {
    run(maestro, ['check-syntax', flow], maestroEnv)
    run('bunx', ['--no-install', 'expo', 'prebuild', '--platform', 'ios', '--no-install'])
    run('pod', ['install', '--project-directory=ios'])
    const xcode = output('xcodebuild', ['-version'])
    const pods = output('pod', ['--version'])
    assertToolchain(xcode, pods, readFileSync(join(ios, 'Podfile.lock'), 'utf8'))
    const runtimes = JSON.parse(sim('list', 'runtimes', '-j')).runtimes as {
      identifier: string
      isAvailable: boolean
    }[]
    assert(
      runtimes.some((r) => r.identifier === runtime && r.isAvailable),
      'Install the iOS 26.3 simulator runtime'
    )
    // Release uses the embedded bundle. Generate compiler fixtures before Xcode invokes Metro.
    withEmbeddedCompilerFixturesSync((fixtures: Record<string, string>) => {
      if (process.env.A107 && process.env.DERIVED_DATA) {
        run(
          'bash',
          [
            resolve(import.meta.dir, '../../../.github/scripts/studio-ios-build.sh'),
            'Release',
            '--prepared',
            'thestraluitestapp',
            'generic/platform=iOS Simulator',
          ],
          fixtures
        )
        return
      }
      run(
        'xcodebuild',
        [
          '-workspace',
          'ios/thestraluitestapp.xcworkspace',
          '-scheme',
          'thestraluitestapp',
          '-configuration',
          'Release',
          '-sdk',
          'iphonesimulator',
          '-destination',
          'generic/platform=iOS Simulator',
          '-derivedDataPath',
          derived,
          'ARCHS=arm64',
          'ONLY_ACTIVE_ARCH=YES',
        ],
        fixtures
      )
    })
    udid = sim('create', name, model, runtime)
    const phone = udid
    const state = (expected: string) =>
      assertDevice(JSON.parse(sim('list', 'devices', '-j')), phone, name, expected)
    state('Shutdown')
    sim('bootstatus', phone, '-b')
    const device = state('Booted')
    const original = [
      sim('ui', phone, 'appearance'),
      sim('ui', phone, 'content_size'),
    ] as const
    try {
      sim('install', phone, app)
      const candidate = join(app, 'main.jsbundle')
      const installed = () =>
        join(sim('get_app_container', phone, bundleId, 'app'), 'main.jsbundle')
      const bundleSha256 = await assertInstalledBundle(candidate, installed())
      const data = () => sim('get_app_container', phone, bundleId, 'data')
      const detox = (report: string, journey: string, files: string[]) => {
        const testEnv = {
          DETOX_DEVICE_UDID: phone,
          DETOX_IOS_APP_PATH: app,
          NATIVE_CROSS_PLATFORM_JOURNEY: journey,
          NATIVE_CROSS_PLATFORM_EMBEDDED_FIXTURES: '1',
        }
        // Start XCTest before the broad suite focuses controls and inspects their accessibility tree.
        const [program, ...prefix] =
          report === 'detox' &&
          process.env.A107 &&
          process.env.NATIVE_CROSS_PLATFORM_MAESTRO_CLI
            ? [
                'bash',
                resolve(
                  import.meta.dir,
                  '../../../.github/scripts/studio-ios-maestro.sh'
                ),
                'native-cross-platform-detox',
                phone,
              ]
            : ['bunx']
        // The existing compiler benchmark belongs to native-timing-budgets. Its functional tests still run.
        run(
          program,
          [
            ...prefix,
            '--no-install',
            'detox',
            'test',
            '-c',
            'ios.sim.release',
            '--reuse',
            '--headless',
            '--retries',
            '0',
            '--artifacts-location',
            join(reports, 'artifacts', report),
            '--maxWorkers',
            '1',
            '--testNamePattern',
            '^(?!.*should benchmark optimized vs non-optimized with shuffled median samples).*$',
            '--json',
            '--outputFile',
            join(reports, report + '.json'),
            ...files,
          ],
          testEnv
        )
      }
      for (const journey of journeys) {
        const appearance = journey === 'appearance-dark' ? 'dark' : 'light'
        const size =
          journey === 'workspace-light'
            ? 'large'
            : 'accessibility-extra-extra-extra-large'
        const documents = join(data(), 'Documents')
        mkdirSync(documents, { recursive: true })
        const marker = join(documents, 'native-cross-platform-' + randomUUID())
        writeFileSync(marker, journey, { flag: 'wx' })
        sim('uninstall', phone, bundleId)
        setProfile(sim, phone, appearance, size)
        sim('shutdown', phone)
        state('Shutdown')
        sim('bootstatus', phone, '-b')
        state('Booted')
        assert.equal(
          sim('ui', phone, 'appearance'),
          appearance,
          'Appearance lost after boot'
        )
        assert.equal(sim('ui', phone, 'content_size'), size, 'Text size lost after boot')
        sim('install', phone, app)
        assertCleanData(data())
        await assertInstalledBundle(candidate, installed())
        detox(journey, journey, [
          '--runTestsByPath',
          '../../tests/e2e/native/NativeCrossPlatformAppearance.native-cross-platform.ts',
        ])
        run(
          maestro,
          [
            '--device',
            phone,
            'test',
            '-e',
            'APPEARANCE=' + appearance,
            '--format',
            'JUNIT',
            '--output',
            join(reports, journey + '.xml'),
            flow,
          ],
          maestroEnv
        )
        if (journey === 'workspace-light') detox('detox', journey, [])
      }
      run('bun', [join(import.meta.dir, 'packed.ts'), 'ios', phone, resolve(packed)])
      writeFileSync(
        join(reports, 'device.json'),
        JSON.stringify({ device, runtime, xcode, pods, java, bundleSha256 }, null, 2)
      )
    } finally {
      setProfile(sim, phone, ...original)
    }
  } finally {
    try {
      if (udid) sim('delete', udid)
    } finally {
      rmSync(scratch, { recursive: true, force: true })
      if (generated) rmSync(ios, { recursive: true, force: true })
    }
  }
}

if (import.meta.main) {
  const [evidence] = process.argv.slice(2)
  assert(evidence, 'Supply an evidence directory outside the checkout')
  await qualify(evidence)
}
