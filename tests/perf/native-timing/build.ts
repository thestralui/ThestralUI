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
const source = resolve(import.meta.dir, '../../..')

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
    'repo/patches',
  ])
  // A new timing command changes package.json on its own PR. Only script
  // changes are immaterial to the installed dependency graph.
  const changed = execFileSync(
    'git',
    ['diff', '--name-only', '-z', commit, '--', 'package.json', '*/package.json'],
    { encoding: 'utf8' }
  )
  for (const path of changed.split('\0').filter(Boolean)) {
    const manifest = (dir: string) => {
      const pkg = JSON.parse(readFileSync(join(dir, path), 'utf8'))
      delete pkg.scripts
      return pkg
    }
    assert.deepEqual(
      manifest(root),
      manifest(source),
      'Preinstalled dependencies differ: ' + path
    )
  }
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
function buildTestApp(root: string, apk: string, canary: boolean) {
  // The parent and candidate can use different workspace names for the same probe.
  const apps = readdirSync(join(root, 'code'))
    .map((name) => join(root, 'code', name))
    .filter((dir) => existsSync(join(dir, 'perf/low-end-budget.json')))
  const split = existsSync(join(root, 'tests/perf/android-timing/low-end-budget.json'))
  if (split) apps.push(join(root, 'apps/harness'))
  assert.equal(apps.length, 1, 'Expected one native timing app')
  const testApp = apps[0]!,
    android = join(testApp, 'android')
  const manifestPath = join(testApp, 'app.json')
  const app = JSON.parse(readFileSync(manifestPath, 'utf8'))
  app.expo.android.package = appId
  writeFileSync(manifestPath, JSON.stringify(app))

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CI: '1',
    NODE_ENV: 'production',
    EXPO_NO_TELEMETRY: '1',
    EXPO_OFFLINE: '1',
  }
  const run = (cmd: string, args: string[], cwd: string) =>
    execFileSync(cmd, args, { cwd, env, stdio: 'inherit' })
  const perf = join(testApp, 'perf')
  mkdirSync(perf, { recursive: true })
  for (const file of ['FrameActivity.kt', 'FrameFixture.tsx', 'entry.js']) {
    const src = join(source, 'tests/perf/android-timing', file)
    if (src !== join(perf, file)) cpSync(src, join(perf, file))
  }
  // The ordinary production renderer strips Profiler callbacks. Select RN's
  // production profiling renderer in the disposable copy for BOTH arms.
  const shim = join(
    root,
    'node_modules/react-native/Libraries/Renderer/shims/ReactFabric.js'
  )
  const renderer = readFileSync(shim, 'utf8')
  assert.ok(renderer.includes('ReactFabric-prod'), 'Unknown React Native renderer shim')
  writeFileSync(shim, renderer.replace('ReactFabric-prod', 'ReactFabric-profiling'))
  // Count JS-requested Fabric layout passes at the synchronous completeRoot
  // boundary (completeSurface -> ShadowTree::commit -> layoutIfNeeded). Android
  // mount notifications can be coalesced or contain no changed layout nodes.
  const profiler = join(dirname(shim), '../implementations/ReactFabric-profiling.js')
  const implementation = readFileSync(profiler, 'utf8')
  const binding = 'completeRoot = reactPrivateInterface.fabricUIManager.completeRoot,'
  assert.equal(implementation.split(binding).length, 2, 'Unknown Fabric layout binding')
  writeFileSync(
    profiler,
    implementation.replace(
      binding,
      `
    layoutPasses = 0,
    performLayout = reactPrivateInterface.fabricUIManager.completeRoot,
    completeRoot = function(root, children) {
      const result = performLayout(root, children);
      global.nativeLoggingHook("UldLayout " + (++layoutPasses), 1);
      return result;
    },`
    )
  )
  if (canary) {
    const fixture = join(perf, 'FrameFixture.tsx')
    const original = readFileSync(fixture, 'utf8')
    assert.ok(
      original.split('const extraRender = false').length === 2,
      'Missing canary injection point'
    )
    writeFileSync(
      fixture,
      original.replace('const extraRender = false', 'const extraRender = true')
    )
  }
  run(
    join(root, 'node_modules/.bin/expo'),
    [
      'prebuild',
      '--platform',
      'android',
      '--no-install',
      '--template',
      join(root, 'node_modules/expo/template.tgz'),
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
  const mirror = join(source, 'repo/ci/native-lanes/android-macos.gradle')
  const mac =
    process.platform === 'darwin' && existsSync(mirror) ? ['--init-script', mirror] : []
  run(
    './gradlew',
    [
      ':app:assembleRelease',
      '--offline',
      '--build-cache',
      '-Pandroid.builder.sdkDownload=false',
      '-PreactNativeArchitectures=' + abi,
      '-Pkotlin.compiler.execution.strategy=in-process',
      '--no-daemon',
      '--max-workers=2',
      '--init-script',
      split
        ? join(root, 'tests/e2e/native/android-init.gradle')
        : '../android-init.gradle',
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
    nativeSha256: packageHash(join(root, 'packages/platforms/native/dist')),
    tokensSha256: packageHash(join(root, 'packages/content/presets/dist')),
  }
}

export function buildRevision(ref: string, apk: string, canary = false) {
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
    copyDependencies(commit, root)
    run('run', 'build:js')
    return { commit, ...buildTestApp(root, apk, canary) }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
