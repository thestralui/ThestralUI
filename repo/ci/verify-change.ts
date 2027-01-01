import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

/**
 * Check one change: the repository checks, then the tests of every package the
 * change can affect. The full suite runs nightly and before a release.
 *
 *   bun run verify           run everything the change needs
 *   bun run verify --plan    print the commands only
 *   bun run verify <ref>     compare with another base, default origin/main
 */
const args = process.argv.slice(2)
const ref = args.find((arg) => !arg.startsWith('--')) ?? 'origin/main'

function git(...args: string[]) {
  const { status, stdout, stderr } = spawnSync('git', args, { encoding: 'utf8' })
  if (status !== 0) throw Error(stderr)
  return stdout.split('\n').filter(Boolean)
}

const [base] = git('merge-base', ref, 'HEAD')
// A rename counts as a change to both paths.
const changed = git('diff', '--name-only', '--no-renames', base).concat(
  git('ls-files', '--others', '--exclude-standard')
)
const touches = (pattern: RegExp) => changed.some((file) => pattern.test(file))

const shared = touches(
  /^(packages|apps\/harness)\/.*\.native\.|\/nitro-style-engine\/(cpp|nitrogen)\//
)
const ios = touches(/^(packages|apps\/harness)\/.*(\.ios\.|\/ios\/|\.podspec$)/)
const android = touches(/^(packages|apps\/harness)\/.*(\.android\.|\/android\/)/)
const native = changed.filter((file) => file.startsWith('tests/e2e/native/'))
const isTest = (file: string) => file.endsWith('.test.ts')
const fullIos =
  shared ||
  ios ||
  native.some((file) => !isTest(file)) ||
  touches(/^tests\/e2e\/maestro\/harness\//)

const filters = [`--filter=...[${base}]`]
// The browser harness never loads phone-only files. Keep affected package tests.
const phoneOnly =
  /^tests\/e2e\/native\/|\.(ios|android|native)\.|\.(kt|kts|java|swift|m|mm|cpp|cc|cxx|h|hh|hpp|hxx|podspec|gradle)$/
if (touches(/^tests\/web\//)) filters.push('--filter=@thestralui/test-app')
else if (changed.length && changed.every((file) => phoneOnly.test(file))) {
  filters.push('--filter=!@thestralui/test-app')
}

const steps: [name: string, command: string[], env?: Record<string, string>][] = [
  ['build', ['bun', 'run', 'build']],
  ['lint', ['bun', 'run', 'lint']],
  ['check', ['bun', 'run', 'check']],
  ['typecheck', ['bun', 'run', 'typecheck']],
  [
    'affected tests',
    // Continue, so one run reports every failing package.
    'bun run turbo run test --concurrency=2 --continue=dependencies-successful'
      .split(' ')
      .concat(filters),
    // Two suites that each take every core time out. The full gate uses 4 too.
    { SKIP_NATIVE_TESTS: '1', VITEST_MAX_WORKERS: '4' },
  ],
]
const files = native.filter((file) => isTest(file) && existsSync(file))
if (fullIos || files.length) {
  const command = ['bun', 'run', '--cwd', 'apps/harness', 'detox:run:ios']
  if (!fullIos) command.push('--runTestsByPath', ...files.map((file) => `../../${file}`))
  // The runner cannot detect changes to compiled native code.
  steps.push(['ios tests', command, shared || ios ? { FORCE_BUILD: '1' } : undefined])
}
if (shared || android) {
  const command = ['bash', 'repo/ci/native-lanes/verify-android.sh']
  // Catch missing devices before running the repository checks or the iPhone suite.
  steps.unshift(['android emulator', [...command, '--check-device']])
  steps.push(['android tests', command])
}

console.info(`${changed.length} files changed since ${ref} (${base.slice(0, 9)})`)
for (const [name, command, env] of steps) {
  console.info(`\n== ${name}: ${command.join(' ')}`)
  if (args.includes('--plan')) continue
  const start = performance.now()
  const { status } = spawnSync(command[0], command.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
  const seconds = Math.round((performance.now() - start) / 1000)
  console.info(`== ${name}: ${status === 0 ? 'passed' : 'FAILED'} in ${seconds} s`)
  if (status !== 0) process.exit(1)
}
