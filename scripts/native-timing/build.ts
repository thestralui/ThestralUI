import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { apkIdentity } from './identity'

export const appId = 'com.thestralui.thestraluitestapp'
export const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
const source = resolve(import.meta.dir, '../..')
const preinstalled = process.env.NATIVE_TIMING_BUDGETS_PREINSTALLED === '1'

// Keep the hoisted workspace links relative to each archived revision. Sharing
// node_modules via a symlink would silently bundle the current checkout twice.
function copyDependencies(commit: string, root: string) {
  execFileSync('git', [
    'diff',
    '--exit-code',
    commit,
    '--',
    'bun.lock',
    'bunfig.toml',
    'package.json',
    '*/package.json',
    'patches',
  ])
  const manifests = execFileSync(
    'git',
    ['ls-files', '-z', 'package.json', '*/package.json'],
    {
      encoding: 'utf8',
    }
  )
  for (const path of manifests.split('\0').filter(Boolean)) {
    const modules = join(dirname(path), 'node_modules')
    const installed = join(source, modules)
    if (existsSync(installed))
      execFileSync('cp', [
        process.platform === 'darwin' ? '-cR' : '-R',
        installed,
        join(root, modules),
      ])
  }
}

function packageHash(dir: string) {
  const hash = createHash('sha256')
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(dir.length + 1))
    .sort()
  assert.ok(files.length, 'Missing package build ' + dir)
  for (const file of files)
    hash.update(file + '\0').update(
      createHash('sha256')
        .update(readFileSync(join(dir, file)))
        .digest()
    )
  return hash.digest('hex')
}

// The two disposable release builds use the same measured screen and native event probe.
export function buildTestApp(root: string, apk: string) {
  // The parent and candidate can use different workspace names for the same probe.
  const apps = readdirSync(join(root, 'code')).filter((name) =>
    existsSync(join(root, 'code', name, 'perf/low-end-budget.json'))
  )
  assert.equal(apps.length, 1, 'Expected one native timing app')
  const testApp = join(root, 'code', apps[0]!),
    android = join(testApp, 'android')
  const manifestPath = join(testApp, 'app.json')
  const app = JSON.parse(readFileSync(manifestPath, 'utf8'))
  app.expo.android.package = appId
  writeFileSync(manifestPath, JSON.stringify(app))

  const env = { ...process.env, CI: '1', NODE_ENV: 'production', EXPO_NO_TELEMETRY: '1' }
  const run = (cmd: string, args: string[], cwd: string) =>
    execFileSync(cmd, args, { cwd, env, stdio: 'inherit' })
  const perf = join(testApp, 'perf')
  mkdirSync(perf, { recursive: true })
  for (const file of ['FrameActivity.kt', 'FrameFixture.tsx', 'entry.js']) {
    const src = join(source, 'code/test-app/perf', file)
    if (src !== join(perf, file)) cpSync(src, join(perf, file))
  }
  run(
    join(root, 'node_modules/.bin/expo'),
    [
      'prebuild',
      '--platform',
      'android',
      '--no-install',
      ...(preinstalled
        ? ['--template', join(root, 'node_modules/expo/template.tgz')]
        : []),
      '--skip-dependency-update',
      'react,react-native',
    ],
    testApp
  )
  const main = join(android, 'app/src/main')
  cpSync(
    join(perf, 'FrameActivity.kt'),
    join(main, 'java', ...appId.split('.'), 'FrameActivity.kt')
  )
  const manifest = join(main, 'AndroidManifest.xml')
  const xml = readFileSync(manifest, 'utf8')
  assert.ok(xml.includes('</application>'))
  writeFileSync(
    manifest,
    xml.replace(
      '</application>',
      '<activity android:name=".FrameActivity" android:exported="true" android:theme="@style/AppTheme" /></application>'
    )
  )
  // Expo resolves its production entry from test-app's package manifest.
  writeFileSync(join(testApp, 'index.js'), "require('./perf/entry')\n")
  const mirror = join(source, 'scripts/native-lanes/android-macos.gradle')
  const mac =
    process.platform === 'darwin' && existsSync(mirror) ? ['--init-script', mirror] : []
  run(
    './gradlew',
    [
      ':app:assembleRelease',
      ...(preinstalled ? ['-Pandroid.builder.sdkDownload=false'] : []),
      '-PreactNativeArchitectures=' + abi,
      '-Pkotlin.compiler.execution.strategy=in-process',
      '--no-daemon',
      '--max-workers=2',
      '--init-script',
      '../android-init.gradle',
      ...mac,
    ],
    android
  )
  cpSync(join(android, 'app/build/outputs/apk/release/app-release.apk'), apk)
  const embedded = execFileSync('unzip', ['-p', apk, 'assets/index.android.bundle'], {
    maxBuffer: 128 * 1024 * 1024,
  })
  assert.ok(
    embedded.includes(Buffer.from('AndroidFrameFixture')) &&
      embedded.includes(Buffer.from('frame-review')),
    'APK lacks the registered frame fixture'
  )
  assert.ok(
    embedded.equals(
      readFileSync(
        join(android, 'app/build/generated/assets/react/release/index.android.bundle')
      )
    ),
    'Packaged JS differs from the release bundle'
  )
  return {
    ...apkIdentity(apk),
    nativeSha256: packageHash(join(root, 'code/core/native/dist')),
    tokensSha256: packageHash(join(root, 'code/core/config/dist')),
  }
}

export function buildRevision(ref: string, apk: string) {
  const commit = execFileSync('git', ['log', '-1', '--format=%H', ref, '--'], {
    encoding: 'utf8',
  }).trim()
  assert.match(commit, /^[a-f0-9]{40}$/)
  const temp = mkdtempSync(join(tmpdir(), 'native-timing-budgets-build-')),
    root = join(temp, 'tree')
  try {
    mkdirSync(root)
    const archive = join(temp, 'source.tar')
    execFileSync('git', ['archive', '--output', archive, commit])
    execFileSync('tar', ['-xf', archive, '-C', root])
    const run = (...args: string[]) =>
      execFileSync('bun', args, { cwd: root, stdio: 'inherit' })
    if (preinstalled) copyDependencies(commit, root)
    else run('install', '--frozen-lockfile', '--ignore-scripts')
    run('run', 'build:js')
    if (!preinstalled) run('install', '--frozen-lockfile')
    return { commit, ...buildTestApp(root, apk) }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
