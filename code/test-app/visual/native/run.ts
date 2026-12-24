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
import { schemes } from '../matrix'
import { prepareAndroidHost } from './androidHost'
import { captureAndroidControls } from './androidControls'
import { withAndroid } from './android'
import { compareScreenshots } from './compare'
import { screenshots, dimensions, masksFor } from './config'
import { prepareIPhoneHost, withIPhone } from './ios'
import { nativeCases } from './roster'
import { wiringCases } from './wiringRoster'

type Config = keyof typeof dimensions
const [action, target, ...names] = process.argv.slice(2)
const update = action === 'update'
const platform = update ? (target ?? 'all') : action
const wiring =
  (action === 'ios' || action === 'android') && target === 'wiring' && !names.length
assert(
  (update || !target || wiring) &&
    (platform === 'ios' || platform === 'android' || platform === 'all'),
  'Expected all, ios [wiring], android [wiring] or update [all|ios|android] [native case names]'
)
// Only an explicit update can select individual native rows. Comparisons
// always capture both complete sets on each requested platform.
const controls = nativeCases.filter((name) => !names.length || names.includes(name))
for (const name of names)
  assert(
    controls.some((row) => row === name),
    'Unknown native case: ' + name
  )
const results = 'test-results/native-visual'
const baselines = 'visual/baselines-native'
// Public wiring captures go to a separate review set for the OS reference apps.
// They never replace or narrow the two baseline sets.
const wiringConfig: Config = platform === 'ios' ? 'ios-glass' : 'android'
const selected = wiring
  ? wiringCases
      .filter(
        (name) =>
          platform === 'android' || (name !== 'NativeToast' && name !== 'NativePopover')
      )
      .flatMap((name) =>
        schemes.map((scheme) => ({
          config: wiringConfig,
          name,
          path: `wiring/${wiringConfig}/${name}-${scheme}.png`,
        }))
      )
  : screenshots.filter(
      ({ config, set, name }) =>
        (platform === 'all' || (platform === 'android') === (config === 'android')) &&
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
const required = wiring
  ? [platform === 'ios' ? join(iosShell, 'Info.plist') : androidShell]
  : [
      ...(platform === 'android'
        ? []
        : [join(app, 'Info.plist'), join(iosShell, 'Info.plist')]),
      ...(platform === 'ios'
        ? []
        : [
            androidShell,
            process.env.DETOX_ANDROID_APP_PATH || join(apks, 'debug/app-debug.apk'),
            process.env.DETOX_ANDROID_TEST_PATH ||
              join(apks, 'androidTest/debug/app-debug-androidTest.apk'),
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

async function capture(serial: string, config: Config, binary?: string) {
  const set = wiring
    ? 'wiring'
    : config === 'ios' || config === 'android'
      ? 'styled'
      : 'native'
  console.log(`Capturing ${set}/${config} on ${serial}`)
  const child = start(
    'detox',
    ['test', '-C', './visual/native/detox.config.js', '-c', 'visual', '--retries', '0'],
    {
      ...process.env,
      NATIVE_VISUAL_DEVICE: serial,
      NATIVE_VISUAL_SET: set,
      NATIVE_VISUAL_CONFIG: config,
      NATIVE_VISUAL_ROWS: wiring ? undefined : controls.join(','),
      DETOX_IOS_APP_PATH: binary,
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
    wiring || !(await metroReady()),
    'Metro port 9034 is in use. Stop the existing packager before capture.'
  )
  const dir = mkdtempSync(join(tmpdir(), 'visual-hosts-'))
  for (const { path } of selected) rmSync(join(results, 'actual', path), { force: true })
  const metro =
    !wiring &&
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
    if (metro) {
      const deadline = Date.now() + 90_000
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
        prepareAndroidHost(androidShell, dir).then((apk) =>
          withAndroid(async (serial) => {
            await captureAndroidControls(serial, apk, wiring ? 'wiring' : controls)
            if (!wiring && !names.length) await capture(serial, 'android')
          })
        )
      )
    if (platform !== 'android') {
      const binary = prepareIPhoneHost(iosShell, dir)
      for (const variant of ['ios-glass', 'ios-compat'] as const) {
        if (wiring && variant !== 'ios-glass') continue
        jobs.push(
          binary.then((host) =>
            withIPhone(host, variant, async (serial, config, installed) => {
              await capture(serial, config, installed)
              if (!wiring && !names.length && config === 'ios-glass')
                await capture(serial, 'ios', app)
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
const files = selected.map(({ config, name: control, path: name }) => ({
  control,
  config,
  name,
  actual: join(results, 'actual', name),
  expected: join(baselines, name),
}))
if (update || wiring) {
  for (const { config, name, actual } of files) {
    const { width, height } = PNG.sync.read(readFileSync(actual))
    assert.deepEqual(
      { width, height },
      dimensions[config],
      `Invalid dimensions for ${name}`
    )
  }
}
if (wiring) {
  console.log(
    `Captured ${files.length} public controls in ${results}/actual/wiring/${wiringConfig}.`
  )
} else if (update) {
  for (const { expected } of files) mkdirSync(dirname(expected), { recursive: true })
  for (const { actual, expected } of files) copyFileSync(actual, expected)
  console.log(
    `Updated ${files.length} native screenshots. Review the changes before accepting.`
  )
} else {
  const failures: string[] = []
  for (const { name, control, config, actual, expected } of files) {
    if (!existsSync(expected)) {
      failures.push(`Missing baseline: ${name}`)
      continue
    }
    const diff = join(results, 'diff', name)
    const { changed, total, passed } = compareScreenshots(
      expected,
      actual,
      diff,
      masksFor(config, control)
    )
    if (changed) console.log(`${name}: ${changed}/${total} pixels changed`)
    if (!passed) failures.push(`${name} differed, see ${diff}`)
  }
  if (failures.length) throw Error(failures.join('\n'))
  console.log(`Compared ${files.length} native screenshots successfully.`)
}
