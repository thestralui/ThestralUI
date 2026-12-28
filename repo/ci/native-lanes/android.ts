import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import profiles from '../../../tests/e2e/native/android-profiles.json'

const {
  withEmbeddedCompilerFixturesSync,
} = require('../../../tests/e2e/native/compiler-fixtures')
const testApp = resolve(import.meta.dir, '../../../apps/harness')
export const androidHostBuildArgs =
  process.platform === 'darwin'
    ? [
        '-Pkotlin.compiler.execution.strategy=in-process',
        '--init-script',
        join(import.meta.dir, 'android-macos.gradle'),
      ]
    : []
const appId = 'com.thestralui.thestraluitestapp'
type Profile = (typeof profiles)[number]

export function assertAndroidProfiles(rows: Profile[]) {
  assert.deepEqual(
    rows.map((p) => p.id).sort(),
    ['low-end', 'standard'],
    'Expected exactly both Android profiles'
  )
  for (const p of rows) {
    assert.match(p.image, /^system-images;android-\d+(\.\d+)?;[a-z_]+$/)
    for (const value of [p.ramMiB, p.cores, p.width, p.height, p.density, p.heapMiB]) {
      assert.ok(
        Number.isSafeInteger(value) && value > 0,
        'Invalid Android hardware profile'
      )
    }
  }
}

// KVM_GET_API_VERSION and KVM_CREATE_VM use Linux's architecture-independent KVM ioctls.
export function probeKvm(path = '/dev/kvm') {
  return execFileSync(
    'python3',
    [
      '-c',
      [
        'import fcntl, os, sys',
        'fd = os.open(sys.argv[1], os.O_RDWR | os.O_CLOEXEC)',
        'api = fcntl.ioctl(fd, 0xAE00, 0)',
        'if api != 12: raise RuntimeError(f"KVM API {api}, expected 12")',
        'os.close(fcntl.ioctl(fd, 0xAE01, 0))',
        'os.close(fd)',
        'print(api)',
      ].join('\n'),
      path,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  ).trim()
}

export function assertAndroidJava(output: string, arch: string) {
  assert.match(output, /\bjava\.version = 17(?:\.|\s)/, 'Java 17 required')
  assert.ok(
    output.includes('os.arch = ' + (arch === 'arm64' ? 'aarch64' : 'amd64') + '\n'),
    'Java architecture mismatch'
  )
}

export function checkJava(arch: string) {
  const java = spawnSync(
    process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin/java') : 'java',
    ['-XshowSettings:properties', '-version'],
    { encoding: 'utf8' }
  )
  if (java.error) throw java.error
  assert.equal(java.status, 0, java.stderr)
  assertAndroidJava(java.stderr, arch)
  return java.stderr.match(/java\.version = (.+)/)![1]
}

export function assertAcceleration(output: string, platform: string) {
  assert.match(output, /^accel:\r?\n0\r?\n/m, 'Emulator acceleration is unavailable')
  assert.match(
    output,
    platform === 'darwin' ? /Hypervisor\.Framework/i : /KVM.*(?:usable|installed)/i
  )
}

export function assertHardware(
  p: Profile,
  expectedName: string,
  actual: {
    serial: string
    name: string
    size: string
    density: string
    cpu: string
    meminfo: string
    heap: string
    fingerprint: string
    abi: string
  },
  abi: string
) {
  assert.match(actual.serial, /^emulator-\d+$/)
  assert.ok(expectedName.startsWith('thestralui-' + p.id + '-'))
  assert.equal(actual.name, expectedName)
  assert.equal(actual.size, 'Physical size: ' + p.width + 'x' + p.height)
  assert.equal(actual.density, 'Physical density: ' + p.density)
  assert.equal(actual.cpu, '0-' + (p.cores - 1))
  const ram = Number(actual.meminfo.match(/^MemTotal:\s+(\d+) kB$/m)?.[1]) / 1024
  assert.ok(ram >= p.ramMiB * 0.85 && ram <= p.ramMiB, 'Android RAM outside profile')
  assert.match(actual.heap, /^[1-9]\d*m$/)
  if (p.id === 'low-end')
    assert.ok(parseInt(actual.heap, 10) <= 192, 'Low-end process heap exceeds 192m')
  assert.ok(actual.fingerprint.trim(), 'Missing Android build fingerprint')
  assert.equal(actual.abi, abi)
}

export function assertBundle(candidate: Buffer, packaged: Buffer, installed: Buffer) {
  assert.ok(candidate.length, 'Candidate bundle is empty')
  const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')
  assert.equal(sha(packaged), sha(candidate), 'APK bundle differs from candidate')
  assert.equal(sha(installed), sha(candidate), 'Installed bundle differs from candidate')
  return sha(candidate)
}

function save(file: string, data: unknown) {
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}

export async function androidLane(id: string, evidence: string, hardwareOnly = false) {
  assertAndroidProfiles(profiles)
  const p = profiles.find((p) => p.id === id)
  assert.ok(p, 'Expected standard or low-end')
  assert.ok(evidence, 'Provide an evidence directory')
  const packed = process.env.NATIVE_CROSS_PLATFORM_PACKED_CONSUMER
  if (!hardwareOnly)
    assert.ok(
      packed,
      'Supply the prepared NATIVE_CROSS_PLATFORM_PACKED_CONSUMER for the native smoke'
    )
  const dir = resolve(evidence, id)
  mkdirSync(dir, { recursive: true })
  for (const result of [
    'detox',
    'interaction',
    'appearance-light',
    'appearance-dark',
    'workspace-light',
    'toolchain',
    'device',
    'bundle',
  ]) {
    rmSync(join(dir, result + '.json'), { force: true })
    rmSync(join(dir, result + '.xml'), { force: true })
  }
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    join(homedir(), 'Library/Android/sdk')
  const cmdTools = join(sdk, 'cmdline-tools/latest/bin')
  const emulator = join(sdk, 'emulator/emulator')
  const adb = join(sdk, 'platform-tools/adb')
  const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
  const env = {
    ...process.env,
    ANDROID_HOME: sdk,
    ANDROID_SDK_ROOT: sdk,
    DETOX_METRO_PORT: '8099',
    RCT_METRO_PORT: '8099',
    EXPO_NO_TELEMETRY: '1',
  }
  const run = (
    tool: string,
    args: string[],
    cwd = testApp,
    extra?: Record<string, string>
  ) => execFileSync(tool, args, { cwd, env: { ...env, ...extra }, stdio: 'inherit' })
  const read = (tool: string, args: string[], timeout = 30_000) =>
    execFileSync(tool, args, { env, encoding: 'utf8', timeout }).trim()
  const java = checkJava(process.arch)
  if (!existsSync(emulator))
    run(join(cmdTools, 'sdkmanager'), ['--sdk_root=' + sdk, 'emulator'])
  const accel = read(emulator, ['-accel-check'])
  assertAcceleration(accel, process.platform)
  save(join(dir, 'toolchain.json'), {
    java,
    arch: process.arch,
    accel,
    kvmApi: process.platform === 'linux' ? probeKvm() : undefined,
  })
  const apkRoot = join(testApp, 'android/app/build')
  const apk = join(apkRoot, 'outputs/apk/release/app-release.apk')
  const testApk = join(
    apkRoot,
    'outputs/apk/androidTest/release/app-release-androidTest.apk'
  )
  if (!hardwareOnly) {
    run('../../node_modules/.bin/expo', [
      'prebuild',
      '--platform',
      'android',
      '--no-install',
      '--skip-dependency-update',
      'react,react-native',
    ])
    withEmbeddedCompilerFixturesSync((fixtures: Record<string, string>) => {
      run(
        './gradlew',
        [
          ':app:createBundleReleaseJsAndAssets',
          '--rerun',
          ':app:assembleRelease',
          ':app:assembleReleaseAndroidTest',
          '-DtestBuildType=release',
          '-PreactNativeArchitectures=' + abi,
          '-PreactNativeDevServerPort=8099',
          ...androidHostBuildArgs,
          '--init-script',
          '../../../tests/e2e/native/android-init.gradle',
          '--init-script',
          '../../../repo/ci/native-lanes/android-detox.gradle',
          '--no-daemon',
          '--max-workers=2',
        ],
        join(testApp, 'android'),
        fixtures
      )
    })
  }

  const home = mkdtempSync(join(tmpdir(), 'thestralui-' + id + '-'))
  const name = home.split('/').at(-1)!
  const consolePort = process.env.STUDIO_ANDROID_CONSOLE_PORT
  if (consolePort) {
    const port = Number(consolePort)
    // Above the 5554-5683 range that Maestro's ADB client scans and the Studio runner sandbox blocks.
    assert(Number.isInteger(port) && port >= 5700 && port <= 5798 && port % 2 === 0)
    Object.assign(env, {
      HOME: home,
      CFFIXED_USER_HOME: home,
      ANDROID_EMULATOR_HOME: home,
    })
  }
  const bootEnv = { ...env, ANDROID_AVD_HOME: home, DETOX_AVD_NAME: name }
  const avd = join(home, name + '.avd')
  try {
    const adbKey = process.env.STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY
    if (consolePort && adbKey) {
      symlinkSync(adbKey, join(home, 'adbkey'))
      symlinkSync(adbKey + '.pub', join(home, 'adbkey.pub'))
    }
    execFileSync(
      join(cmdTools, 'avdmanager'),
      [
        'create',
        'avd',
        '--name',
        name,
        '--device',
        p.device,
        '--package',
        p.image + ';' + abi,
        '--path',
        avd,
      ],
      { env: bootEnv, input: 'no\n', stdio: ['pipe', 'inherit', 'inherit'] }
    )
    const configPath = join(avd, 'config.ini')
    const config = readFileSync(configPath, 'utf8')
    const values: Record<string, string | number> = {
      'hw.ramSize': p.ramMiB,
      'hw.cpu.ncore': p.cores,
      'hw.lcd.width': p.width,
      'hw.lcd.height': p.height,
      'hw.lcd.density': p.density,
      'vm.heapSize': p.heapMiB,
      'disk.dataPartition.size': '2G',
      'hw.sdCard': 'no',
      showDeviceFrame: 'no',
    }
    writeFileSync(
      configPath,
      config
        .split('\n')
        .filter((line) => line && !Object.hasOwn(values, line.split('=')[0].trim()))
        .concat(Object.entries(values).map(([k, v]) => k + '=' + v))
        .join('\n') + '\n'
    )
    const log = openSync(join(dir, 'emulator.log'), 'w')
    const child = spawn(
      emulator,
      [
        '-avd',
        name,
        ...(consolePort ? ['-ports', consolePort + ',' + (Number(consolePort) + 1)] : []),
        ...(id === 'low-end' ? ['-lowram'] : []),
        '-no-window',
        '-no-audio',
        '-no-snapshot',
        '-no-boot-anim',
        '-gpu',
        'swiftshader_indirect',
        '-memory',
        String(p.ramMiB),
        '-cores',
        String(p.cores),
      ],
      { env: bootEnv, stdio: ['ignore', log, log] }
    )
    closeSync(log)
    const finished = new Promise<void>((res) => {
      child.once('close', () => res())
      child.once('error', () => res())
    })
    const bootedSerialForName = () => {
      const list = read(adb, ['devices'])
      if (consolePort) {
        for (const row of list
          .split('\n')
          .slice(1)
          .filter((line) => line.trim())) {
          assert.equal(
            row.trim().split(/\s+/)[0],
            'emulator-' + consolePort,
            'Unexpected ADB transport'
          )
        }
      }
      for (const [, serial] of list.matchAll(/^(emulator-\d+)\s+device$/gm)) {
        const response = spawnSync(adb, ['-s', serial, 'emu', 'avd', 'name'], {
          env,
          timeout: 3000,
          encoding: 'utf8',
        })
        if (response.status !== 0 || response.stdout.trim().split(/\r?\n/)[0] !== name)
          continue
        // ADB can reconnect between identifying the AVD and reading its boot property.
        const boot = spawnSync(
          adb,
          ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'],
          {
            env,
            timeout: 3000,
            encoding: 'utf8',
          }
        )
        if (boot.status === 0 && boot.stdout.trim() === '1') return serial
      }
    }
    try {
      let serial: string | undefined
      const deadline = Date.now() + 300000
      do {
        if (child.exitCode !== null || child.signalCode || !child.pid)
          throw Error(
            `Emulator exited during boot (${child.exitCode ?? child.signalCode}). See ` +
              join(dir, 'emulator.log')
          )
        serial = bootedSerialForName()
        if (serial) break
        if (Date.now() >= deadline) throw Error('Emulator boot timeout for ' + name)
        await delay(1000)
      } while (!serial)
      const device = (...args: string[]) => read(adb, ['-s', serial!, ...args])
      const shell = (...args: string[]) => device('shell', ...args)
      const actual = {
        name: device('emu', 'avd', 'name').split(/\r?\n/)[0],
        serial,
        size: shell('wm', 'size'),
        density: shell('wm', 'density'),
        cpu: shell('cat', '/sys/devices/system/cpu/possible'),
        meminfo: shell('cat', '/proc/meminfo'),
        heap: shell('getprop', 'dalvik.vm.heapgrowthlimit'),
        fingerprint: shell('getprop', 'ro.build.fingerprint'),
        abi: shell('getprop', 'ro.product.cpu.abi'),
      }
      assertHardware(p, name, actual, abi)
      save(join(dir, 'device.json'), { id, ...actual })
      // sys.boot_completed can precede delivery of the broadcasts already queued at boot.
      const remaining = deadline - Date.now()
      assert(remaining > 0, 'Emulator boot deadline exceeded for ' + name)
      read(adb, ['-s', serial, 'shell', 'am', 'wait-for-broadcast-barrier'], remaining)
      shell('am', 'wait-for-broadcast-idle')
      if (hardwareOnly) return
      shell('svc', 'power', 'stayon', 'true')
      shell('wm', 'dismiss-keyguard')
      shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1')
      const gesture = 'com.android.internal.systemui.navbar.gestural'
      shell('cmd', 'overlay', 'enable-exclusive', '--category', gesture)
      assert.match(
        shell('cmd', 'overlay', 'list'),
        /^\[x\] com\.android\.internal\.systemui\.navbar\.gestural$/m
      )
      device('install', '-r', apk)
      device('install', '-r', testApk)
      const installed = shell('pm', 'path', appId).match(
        /^package:(\/[^\n]+\/base\.apk)$/m
      )?.[1]
      assert.ok(installed, 'Expected installed base APK')
      const pulled = join(home, 'installed.apk')
      device('pull', installed, pulled)
      const bundle = (path: string) =>
        execFileSync('unzip', ['-p', path, 'assets/index.android.bundle'], {
          maxBuffer: 128 * 1024 * 1024,
        })
      const sha = assertBundle(
        readFileSync(
          join(apkRoot, 'generated/assets/react/release/index.android.bundle')
        ),
        bundle(apk),
        bundle(pulled)
      )
      save(join(dir, 'bundle.json'), { sha256: sha, release: true, package: appId })
      const tests = (label: string, args: string[], journey = '') => {
        execFileSync(
          '../../node_modules/.bin/detox',
          [
            'test',
            '-c',
            'android.att.release',
            '--reuse',
            '--retries',
            '0',
            '--artifacts-location',
            join(dir, 'artifacts-' + label),
            '--',
            '--json',
            '--outputFile',
            join(dir, label + '.json'),
            ...args,
          ],
          {
            cwd: testApp,
            env: {
              ...bootEnv,
              ANDROID_SERIAL: serial,
              NATIVE_CROSS_PLATFORM_ANDROID_SERIAL: serial,
              NATIVE_CROSS_PLATFORM_ANDROID_AVD: name,
              NATIVE_CROSS_PLATFORM_PROFILE: id,
              NATIVE_CROSS_PLATFORM_EVIDENCE_DIR: dir,
              NATIVE_CROSS_PLATFORM_JOURNEY: journey,
              NATIVE_CROSS_PLATFORM_EMBEDDED_FIXTURES: '1',
            },
            stdio: 'inherit',
          }
        )
      }
      // Full functional suite excludes the native timing benchmark requested separately.
      const failures: Error[] = []
      const attempt = (task: () => void) => {
        try {
          task()
        } catch (error) {
          failures.push(error as Error)
        }
      }
      const profile = (night: string, scale: string) => {
        shell('cmd', 'uimode', 'night', night)
        shell('settings', 'put', 'system', 'font_scale', scale)
        assert.equal(shell('cmd', 'uimode', 'night'), 'Night mode: ' + night)
        assert.equal(
          Number(shell('settings', 'get', 'system', 'font_scale')),
          Number(scale)
        )
      }
      profile('no', '1.0')
      attempt(() =>
        tests(
          'detox',
          [
            '--testNamePattern',
            '^(?!.*should benchmark optimized vs non-optimized with shuffled median samples).*$',
          ],
          'workspace-light'
        )
      )
      attempt(() =>
        tests('interaction', [
          '--testMatch',
          '**/AndroidInteraction.android.ts',
          '--runTestsByPath',
          '../../tests/e2e/native/native-cross-platform/AndroidInteraction.android.ts',
        ])
      )
      for (const journey of ['workspace-light', 'appearance-light', 'appearance-dark']) {
        attempt(() => {
          profile(
            journey.endsWith('-dark') ? 'yes' : 'no',
            journey === 'workspace-light' ? '1.0' : '2.0'
          )
          assert.equal(shell('pm', 'clear', appId), 'Success')
          tests(
            journey,
            [
              '--runTestsByPath',
              '../../tests/e2e/native/NativeCrossPlatformAppearance.native-cross-platform.ts',
            ],
            journey
          )
          const maestro = process.env.NATIVE_CROSS_PLATFORM_MAESTRO_BIN
          assert.ok(maestro, 'Missing verified Maestro executable')
          run(maestro, [
            '--device',
            serial!,
            'test',
            '-e',
            'APPEARANCE=' + (journey.endsWith('-dark') ? 'dark' : 'light'),
            '--format',
            'JUNIT',
            '--output',
            join(dir, journey + '.xml'),
            '../../tests/e2e/maestro/harness/.maestro/flows/native-cross-platform-appearance.yaml',
          ])
        })
      }
      attempt(() =>
        run(
          'bun',
          ['repo/ci/native-lanes/packed.ts', 'android', serial!, resolve(packed!)],
          join(testApp, '../..')
        )
      )
      if (failures.length)
        throw new AggregateError(failures, failures.map((e) => e.message).join('\n'))
    } finally {
      if (child.exitCode === null && !child.signalCode) child.kill('SIGTERM')
      await Promise.race([finished, delay(10000, undefined, { ref: false })])
      if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL')
      await finished
    }
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
}

if (import.meta.main)
  await androidLane(
    process.argv[2],
    process.argv[3],
    process.argv[4] === '--hardware-only'
  )
