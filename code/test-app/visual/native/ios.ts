import { execFile, execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execute = promisify(execFile)

// Embed this checkout's screen and fonts. The host only supplies native modules.
export async function prepareIPhoneHost(app: string, dir: string) {
  const id = execFileSync(
    'plutil',
    ['-extract', 'CFBundleIdentifier', 'raw', join(app, 'Info.plist')],
    { encoding: 'utf8' }
  ).trim()
  if (id !== 'com.thestralui.thestraluitestapp')
    throw Error('Use the ThestralUI test app')
  const binary = join(dir, 'NativeControls.app')
  cpSync(app, binary, { recursive: true })
  await execute(
    'expo',
    [
      'export:embed',
      '--platform',
      'ios',
      '--entry-file',
      'visual/native/entry.tsx',
      '--bundle-output',
      join(binary, 'main.jsbundle'),
      '--assets-dest',
      binary,
      '--dev',
      'false',
      '--minify',
      'false',
      '--max-workers',
      '5',
    ],
    {
      env: { ...process.env, NODE_ENV: 'production', CI: '1', EXPO_NO_TELEMETRY: '1' },
      maxBuffer: 8 * 1024 * 1024,
    }
  )
  return binary
}

function simctl(...args: string[]) {
  return execFileSync('xcrun', ['simctl', ...args], {
    encoding: 'utf8',
    timeout: 180_000,
  }).trim()
}

export async function withIPhone(
  app: string,
  config: 'ios-glass' | 'ios-compat',
  run: (
    serial: string,
    config: 'ios-glass' | 'ios-compat',
    binary: string
  ) => Promise<void>
) {
  const directory = mkdtempSync(join(tmpdir(), 'native-visual-'))
  const binary = join(directory, 'thestraluitestapp.app')
  let serial = ''
  function cleanup() {
    if (serial) {
      try {
        simctl('shutdown', serial)
      } finally {
        simctl('delete', serial)
        serial = ''
      }
    }
    rmSync(directory, { recursive: true, force: true })
  }
  process.on('exit', cleanup)
  try {
    cpSync(app, binary, { recursive: true })
    serial = simctl(
      'create',
      'Native visual iPhone 17',
      'com.apple.CoreSimulator.SimDeviceType.iPhone-17',
      'com.apple.CoreSimulator.SimRuntime.iOS-26-2'
    )
    console.log('Booting iPhone 17 on iOS 26.2', serial)
    await execute('xcrun', ['simctl', 'bootstatus', serial, '-b'], { timeout: 180_000 })
    simctl(
      'spawn',
      serial,
      'defaults',
      'write',
      'com.apple.Accessibility',
      'ReduceMotionEnabled',
      '-bool',
      'true'
    )
    simctl(
      'spawn',
      serial,
      'defaults',
      'write',
      'com.apple.Accessibility',
      'AccessibilityReduceMotion',
      '-bool',
      'true'
    )
    // A new simulator inherits the host's keyboards. A multilingual keyboard
    // can cover the first focused field with a setup prompt on iOS 26.
    const write = (...args: string[]) =>
      simctl('spawn', serial, 'defaults', 'write', '-g', ...args)
    write('AppleLanguages', '-array', 'en-US')
    write('AppleLocale', '-string', 'en_US')
    for (const key of ['AppleKeyboards', 'ApplePasscodeKeyboards']) {
      write(key, '-array', 'en_US@sw=QWERTY', 'emoji')
    }
    simctl('ui', serial, 'content_size', 'large')
    simctl(
      'status_bar',
      serial,
      'override',
      '--time',
      '9:41',
      '--dataNetwork',
      'wifi',
      '--wifiMode',
      'active',
      '--wifiBars',
      '3',
      '--cellularMode',
      'active',
      '--cellularBars',
      '4',
      '--batteryState',
      'charged',
      '--batteryLevel',
      '100'
    )

    // Use the same Info.plist flag as ThestralGlass and Expo, on a disposable copy.
    execFileSync('plutil', [
      '-replace',
      'UIDesignRequiresCompatibility',
      '-bool',
      config === 'ios-compat' ? 'YES' : 'NO',
      join(binary, 'Info.plist'),
    ])
    await run(serial, config, binary)
  } finally {
    process.off('exit', cleanup)
    cleanup()
  }
}
