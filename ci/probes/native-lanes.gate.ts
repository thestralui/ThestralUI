import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { accessSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  checkFlow,
  devices,
  testApp,
  readRoster,
  requireProfileOwner,
  verifyParity,
} from '../../repo/ci/native-lanes/contracts'
import { flowFiles } from '../../repo/ci/native-lanes/maestro'
import { loadBaseline, type Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

function collectIds(dirs: string[]) {
  const ids = new Set<string>()
  for (const dir of dirs) {
    for (const path of new Bun.Glob('**/*.{js,jsx,ts,tsx}').scanSync(dir)) {
      const source = readFileSync(join(dir, path), 'utf8')
      for (const match of source.matchAll(/\btestID\s*=\s*["']([^"']+)["']/g))
        ids.add(match[1])
      if (source.includes('testID={`toast-item-${index}`}')) ids.add('toast-item-0')
    }
  }
  return ids
}

export default {
  name: 'native-lanes',
  description:
    'Validate portable scenarios, device contracts, profile ownership and Maestro flows. Run selected native cross-platform acceptance lanes.',
  async run() {
    const violations: Violation[] = []
    const notes: string[] = []
    readRoster(process.cwd())
    const policy = readFileSync('.github/CODEOWNERS', 'utf8')
    for (const file of [
      'tests/e2e/native/android-profiles.json',
      'repo/ci/native-lanes/android.ts',
      'repo/ci/native-lanes/ios.ts',
    ]) {
      requireProfileOwner(policy, file)
    }
    const app = JSON.parse(readFileSync(testApp + '/app.json', 'utf8')).expo
    assert.equal(app.android.package, app.ios.bundleIdentifier)
    const appIds = collectIds([testApp + '/src'])
    const registry = readFileSync(testApp + '/src/usecases/index.native.ts', 'utf8')
    const navigation = readFileSync(testApp + '/src/App.native.tsx', 'utf8')
    if (navigation.includes('testID={`test-case-${page}`}')) {
      for (const match of registry.matchAll(/^\s+(\w+): \(\) =>/gm))
        appIds.add('test-case-' + match[1])
    }
    const consumer = 'tests/packed-consumers/native/device'
    const consumerId = JSON.parse(readFileSync(consumer + '/app.json', 'utf8')).expo
    assert.equal(consumerId.android.package, consumerId.ios.bundleIdentifier)
    const consumerIds = collectIds([consumer])
    for (const path of flowFiles()) {
      const packed = path.startsWith(consumer + '/')
      for (const snippet of checkFlow(
        readFileSync(path, 'utf8'),
        packed ? consumerId.android.package : app.android.package,
        packed ? consumerIds : appIds
      )) {
        violations.push({ path, rule: 'maestro-flow', snippet })
      }
    }
    if (violations.length && !(await loadBaseline('native-lanes')).entries.length)
      return { violations, notes }
    const run = (args: string[], cwd = '.', env = process.env) =>
      execFileSync('bun', args, { cwd, env, stdio: 'inherit' })
    const selfTests = [
      './ci/probes/native-lanes.test.ts',
      './ci/probes/ios-native.test.ts',
      './repo/ci/native-lanes/android.test.ts',
      './repo/ci/tests/native-cross-platform-scenarios.test.ts',
    ]
    for (const file of selfTests) accessSync(file)
    run(['test', ...selfTests])
    run(
      [
        'x',
        'vitest',
        'run',
        '-c',
        '../../packages/vite-plugin-internal/src/vite.config.ts',
        'NativeCrossPlatformScenarios.native.test.tsx',
      ],
      'code/ui/components-test',
      { ...process.env, THESTRALUI_TARGET: 'native' }
    )
    run(
      [
        'x',
        'vitest',
        'run',
        '-c',
        '../../packages/vite-plugin-internal/src/vite.config.ts',
        'NativeCrossPlatformScenarios.web.test.tsx',
      ],
      'code/ui/components-test',
      {
        ...process.env,
        THESTRALUI_TARGET: 'web',
        DISABLE_REACT_NATIVE: '1',
        TEST_ENVIRONMENT: 'jsdom',
      }
    )
    const lane = process.env.NATIVE_CROSS_PLATFORM_LANE
    if (lane === 'maestro') {
      const { NATIVE_CROSS_PLATFORM_MAESTRO_ZIP, NATIVE_CROSS_PLATFORM_MAESTRO_DIR } =
        process.env
      assert(
        NATIVE_CROSS_PLATFORM_MAESTRO_ZIP && NATIVE_CROSS_PLATFORM_MAESTRO_DIR,
        'Supply the Maestro archive and a fresh tool directory'
      )
      run([
        'repo/ci/native-lanes/maestro.ts',
        NATIVE_CROSS_PLATFORM_MAESTRO_ZIP,
        NATIVE_CROSS_PLATFORM_MAESTRO_DIR,
      ])
    } else if (lane === 'web') {
      run(
        [
          'x',
          'playwright',
          'test',
          '-c',
          '../../tests/web/playwright.native-cross-platform.config.ts',
        ],
        testApp
      )
    } else if (lane === 'parity' || devices.some((profile) => profile === lane)) {
      const evidence = process.env.NATIVE_CROSS_PLATFORM_EVIDENCE_DIR
      assert(evidence, 'NATIVE_CROSS_PLATFORM_EVIDENCE_DIR is required for ' + lane)
      if (lane === 'parity') verifyParity(process.cwd(), evidence)
      else if (lane === 'ios') run(['repo/ci/native-lanes/ios.ts', evidence])
      else run(['repo/ci/native-lanes/android.ts', lane!, evidence])
    } else {
      assert(!lane, 'Unknown NATIVE_CROSS_PLATFORM_LANE ' + lane)
      notes.push(
        'Ran offline checks, the RN renderer and the web DOM suite. NATIVE_CROSS_PLATFORM_LANE selects maestro, web, ios, standard, low-end or parity. CI requires every lane.'
      )
    }
    return { violations, notes }
  },
} satisfies Gate
