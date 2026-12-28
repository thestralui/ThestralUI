import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { PNG } from 'pngjs'
import { prepareAndroidHost, signAndroidApk } from './androidHost'
import { captureAndroidControls } from './androidControls'
import { withAndroid } from './android'
import { compareScreenshots } from './compare'
import { sets, captureCases, dimensions, masksFor } from './config'
import { prepareIPhoneHost, withIPhone } from './ios'
import { nativeCases } from './roster'
import { compareWiring } from './compareWiring'

type Config = keyof typeof dimensions
const [action, target, ...names] = process.argv.slice(2)
const update = action === 'update'
const componentsOnly = action === 'components'
const wiringOnly =
  (action === 'ios' || action === 'android') && target === 'wiring' && !names.length
const releaseOnly = componentsOnly || wiringOnly
const compareComponents = !update && !wiringOnly
const platform = update || componentsOnly ? (target ?? 'all') : action
assert(
  (update || wiringOnly || (!names.length && (componentsOnly || !target))) &&
    (platform === 'ios' || platform === 'android' || platform === 'all'),
  'Expected all, ios [wiring], android [wiring], components [all|ios|android] or update [all|ios|android] [native case names]'
)
// Only an explicit update can select individual native rows. Comparisons
// always capture every row of each selected set. Standalone references
// are never replaced by an application screenshot during an update.
const controls = nativeCases.filter((name) => !names.length || names.includes(name))
for (const name of names)
  assert(
    controls.some((row) => row === name),
    'Unknown native case: ' + name
  )
const results = 'test-results/native-visual'
const baselines = '../../tests/visual/baselines-native'
const selected = captureCases.filter(
  ({ config, set, name }) =>
    (!wiringOnly || set === 'wiring') &&
    (platform === 'all' || (platform === 'android') === (config === 'android')) &&
    (!componentsOnly || set === 'components' || set === 'wiring') &&
    (!update || (set !== 'components' && set !== 'wiring')) &&
    (!names.length || (set === 'native' && names.includes(name)))
)
const iosShell =
  process.env.NATIVE_VISUAL_IOS_APP ||
  'ios/build/Build/Products/Release-iphonesimulator/thestraluitestapp.app'
const androidShell =
  process.env.NATIVE_VISUAL_ANDROID_APK ||
  'android/app/build/outputs/apk/release/app-release.apk'
const app =
  process.env.DETOX_IOS_APP_PATH ||
  'ios/build/Build/Products/Debug-iphonesimulator/thestraluitestapp.app'
const apks = 'android/app/build/outputs/apk'
const androidDebugTest =
  process.env.DETOX_ANDROID_TEST_PATH ||
  join(apks, 'androidTest/debug/app-debug-androidTest.apk')
const androidVisualTest = process.env.NATIVE_VISUAL_ANDROID_TEST_APK || androidDebugTest
const required = [
  ...(platform === 'android'
    ? []
    : [...(releaseOnly ? [] : [join(app, 'Info.plist')]), join(iosShell, 'Info.plist')]),
  ...(platform === 'ios'
    ? []
    : [
        androidShell,
        ...(compareComponents ? [androidVisualTest] : []),
        ...(releaseOnly
          ? []
          : [
              process.env.DETOX_ANDROID_APP_PATH || join(apks, 'debug/app-debug.apk'),
              androidDebugTest,
            ]),
      ]),
]
for (const path of required) assert(existsSync(path), `Missing phone build: ${path}`)

// Each tool owns a process group so interrupting the runner also stops its workers.
const children = new Set<ChildProcess>()
function start(tool: string, args: string[], env: NodeJS.ProcessEnv) {
  const child = spawn(tool, args, { detached: true, stdio: 'inherit', env })
  children.add(child)
  child.once('close', () => children.delete(child))
  return child
}

function stopTools() {
  for (const child of children) {
    if (!child.pid || child.exitCode !== null || child.signalCode) continue
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      // The process group may have exited between the check and the signal.
      child.kill('SIGTERM')
    }
  }
}

async function capture(
  serial: string,
  config: Config,
  set: keyof typeof sets,
  binary?: string,
  testBinary?: string
) {
  console.log(`Capturing ${set}/${config} on ${serial}`)
  const child = start(
    'detox',
    [
      'test',
      '-C',
      '../../tests/visual/native/detox.config.js',
      '-c',
      'visual',
      '--retries',
      '0',
    ],
    {
      ...process.env,
      NATIVE_VISUAL_DEVICE: serial,
      NATIVE_VISUAL_SET: set,
      NATIVE_VISUAL_CONFIG: config,
      NATIVE_VISUAL_ROWS:
        set === 'wiring'
          ? undefined
          : (set === 'native' ? controls : sets[set].names).join(','),
      ...(set === 'wiring' &&
        process.env.TEST_INTEGRITY_DETOX_REPORT && {
          TEST_INTEGRITY_DETOX_REPORT:
            process.env.TEST_INTEGRITY_DETOX_REPORT + '-wiring',
        }),
      ...(config === 'android'
        ? binary && {
            DETOX_ANDROID_APP_PATH: binary,
            DETOX_ANDROID_TEST_PATH: testBinary,
          }
        : {
            DETOX_IOS_APP_PATH: binary,
            DETOX_DEVICE_UDID: serial,
            SIM_DEVICE_ID: serial,
          }),
      DETOX_METRO_PORT: '9034',
    }
  )
  const code = await new Promise((resolve, reject) => {
    child.on('error', reject)
    child.on('close', resolve)
  })
  assert.equal(code, 0, `Detox failed for ${config}`)
}

async function metroReady() {
  try {
    const result = await fetch('http://127.0.0.1:9034/status', {
      signal: AbortSignal.timeout(1500),
    })
    return (await result.text()).includes('packager-status:running')
  } catch {
    return false
  }
}

async function run() {
  assert(
    releaseOnly || !(await metroReady()),
    'Metro port 9034 is in use. Stop the existing packager before capture.'
  )
  const dir = mkdtempSync(join(tmpdir(), 'visual-hosts-'))
  for (const { path } of selected) rmSync(join(results, 'actual', path), { force: true })
  const metro =
    !releaseOnly &&
    start('expo', ['start', '--offline', '--dev-client', '--port', '9034'], {
      ...process.env,
      NATIVE_VISUAL_PEERS: undefined,
      CI: '1',
      EXPO_NO_TELEMETRY: '1',
    })
  const interrupt = () => process.exit(1)
  process.on('exit', stopTools)
  process.on('SIGTERM', interrupt)
  process.on('SIGINT', interrupt)
  try {
    const deadline = Date.now() + 90_000
    if (metro) {
      while (!(await metroReady())) {
        assert(
          metro.pid && metro.exitCode === null && Date.now() < deadline,
          'Metro failed to start'
        )
        await delay(500)
      }
    }
    // Share Metro across the phones. Let both runners finish cleanup before stopping it.
    const jobs: Promise<void>[] = []
    if (platform !== 'ios')
      jobs.push(
        prepareAndroidHost(androidShell, dir).then(async (apk) => {
          const testApk = join(dir, 'native-controls-test.apk')
          if (compareComponents) await signAndroidApk(androidVisualTest, testApk)
          return withAndroid(async (serial) => {
            if (!releaseOnly) await captureAndroidControls(serial, apk, controls)
            if (!update) await captureAndroidControls(serial, apk, 'wiring')
            if (compareComponents)
              await capture(serial, 'android', 'components', apk, testApk)
            if (!releaseOnly && !names.length) await capture(serial, 'android', 'styled')
          })
        })
      )
    if (platform !== 'android') {
      const binary = prepareIPhoneHost(iosShell, dir)
      for (const variant of ['ios-glass', 'ios-compat'] as const) {
        if (releaseOnly && variant !== 'ios-glass') continue
        jobs.push(
          binary.then((host) =>
            withIPhone(host, variant, async (serial, config, installed) => {
              if (!releaseOnly) await capture(serial, config, 'native', installed)
              if (config === 'ios-glass') {
                if (!update) await capture(serial, config, 'wiring', installed)
                if (compareComponents)
                  await capture(serial, config, 'components', installed)
                if (!releaseOnly && !names.length)
                  await capture(serial, 'ios', 'styled', app)
              }
            })
          )
        )
      }
    }
    for (const result of await Promise.allSettled(jobs)) {
      if (result.status === 'rejected') throw result.reason
    }
  } finally {
    stopTools()
    rmSync(dir, { recursive: true, force: true })
    process.off('exit', stopTools)
    process.off('SIGTERM', interrupt)
    process.off('SIGINT', interrupt)
  }
}

// Stage complete captures before writing any references. A failed launch, changed
// resolution or interrupted suite must never promote a partial run.
await run()
const files = selected.map(({ set, config, name: control, path: name }) => ({
  set,
  control,
  config,
  name,
  actual: join(results, 'actual', name),
  expected: join(baselines, name),
}))
for (const { set, config, name, actual } of files) {
  if (!update && set !== 'wiring') continue
  const { width, height } = PNG.sync.read(readFileSync(actual))
  assert.deepEqual(
    { width, height },
    dimensions[config],
    `Invalid dimensions for ${name}`
  )
}
if (update) {
  for (const { expected } of files) mkdirSync(dirname(expected), { recursive: true })
  for (const { actual, expected } of files) copyFileSync(actual, expected)
  console.log(
    `Updated ${files.length} native screenshots. Review the changes before accepting.`
  )
} else {
  const failures: string[] = []
  for (const { set, name, control, config, actual, expected } of files) {
    if (!existsSync(expected)) {
      failures.push(`Missing baseline: ${name}`)
      continue
    }
    const diff = join(results, 'diff', name)
    const { changed, total, passed } =
      set === 'wiring'
        ? compareWiring(baselines, name, actual, diff)
        : compareScreenshots(
            expected,
            actual,
            diff,
            masksFor(config, control),
            set === 'components'
          )
    if (changed) console.log(`${name}: ${changed}/${total} pixels changed`)
    if (!passed) failures.push(`${name} differed, see ${diff}`)
  }
  if (failures.length) throw Error(failures.join('\n'))
  console.log(`Compared ${files.length} native screenshots successfully.`)
}
