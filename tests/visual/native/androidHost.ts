import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const execute = promisify(execFile)

export function androidBuildTools() {
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    join(homedir(), 'Library/Android/sdk')
  const tools = join(sdk, 'build-tools')
  const version = readdirSync(tools)
    .filter((name) => /^\d+\.\d+\.\d+$/.test(name))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0]
  assert(version, 'Android SDK build-tools are required for the visual host')
  return join(tools, version)
}

// Use a prebuilt Expo release shell containing the Android native modules. Only
// the disposable copy gets the test bundle, assets and local debug signature.
export async function prepareAndroidHost(apk: string, dir: string): Promise<string> {
  const app = resolve(import.meta.dirname, '../../../apps/harness')
  const tools = androidBuildTools()
  const zipalign = join(tools, 'zipalign')
  const output = resolve(dir, 'native-controls.apk')
  assert.notEqual(resolve(apk), output, 'Use a separate source APK')
  mkdirSync(dir, { recursive: true })
  const cwd = mkdtempSync(resolve(dir, 'embed-'))
  try {
    const assets = join(cwd, 'assets')
    mkdirSync(join(assets, 'fonts'), { recursive: true })
    await execute(
      join(app, '../../node_modules/.bin/expo'),
      [
        'export:embed',
        '--platform',
        'android',
        '--entry-file',
        'visual/native/entry.tsx',
        '--bundle-output',
        join(assets, 'index.android.bundle'),
        '--dev',
        'false',
        '--minify',
        'false',
        '--max-workers',
        '5',
      ],
      {
        cwd: app,
        env: { ...process.env, NODE_ENV: 'production', CI: '1', EXPO_NO_TELEMETRY: '1' },
        maxBuffer: 8 * 1024 * 1024,
      }
    )

    // Expo's raw Android resources would require a new resource table. Instead
    // ReactFontManager can load named font families directly from assets/fonts.
    const fonts = join(app, '../../node_modules/@thestralui/font-inter/otf')
    copyFileSync(join(fonts, 'Inter-Medium.otf'), join(assets, 'fonts/Inter.otf'))
    for (const name of ['Inter_bold.otf', 'InterBold.otf']) {
      copyFileSync(join(fonts, 'Inter-Bold.otf'), join(assets, 'fonts', name))
    }
    const photo = 'live-landscape.jpg'
    copyFileSync(join(app, 'visual/native', photo), join(assets, photo))

    copyFileSync(apk, join(cwd, 'unsigned.apk'))
    await execute('zip', ['-q', '-0', '-r', 'unsigned.apk', 'assets'], { cwd })
    await execute(zipalign, ['-P', '16', '4', 'unsigned.apk', 'aligned.apk'], { cwd })
    await signAndroidApk(join(cwd, 'aligned.apk'), join(cwd, 'signed.apk'))
    await execute(zipalign, ['-c', '-P', '16', '4', 'signed.apk'], { cwd })
    renameSync(join(cwd, 'signed.apk'), output)
    return output
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

// Android requires instrumentation and target APKs to share a certificate.
// The generated project and the Studio host can have different debug keys.
export async function signAndroidApk(input: string, output: string) {
  const apksigner = join(androidBuildTools(), 'apksigner')
  assert.notEqual(resolve(input), resolve(output), 'Use a disposable APK copy')
  await execute(apksigner, [
    'sign',
    '--ks',
    join(homedir(), '.android/debug.keystore'),
    '--ks-key-alias',
    'androiddebugkey',
    '--ks-pass',
    'pass:android',
    '--key-pass',
    'pass:android',
    '--v4-signing-enabled',
    'false',
    '--out',
    output,
    input,
  ])
  await execute(apksigner, ['verify', output])
}
