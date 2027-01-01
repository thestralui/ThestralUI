import { spawnSync } from 'node:child_process'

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

// Source that only runs on a phone, and the suites that run there. Package
// tests cover shared code with both phone targets on every change.
const phone =
  /^(packages|apps\/harness)\/.*\.native\.|\/nitro-style-engine\/(cpp|nitrogen)\//
const phoneTests = /^tests\/e2e\/(native|maestro\/harness)\//
const ios = /^(packages|apps\/harness)\/.*(\.ios\.|\/ios\/|\.podspec$)/
const android = /^(packages|apps\/harness)\/.*(\.android\.|\/android\/)/
const bothPhones = touches(phone) || touches(phoneTests)

const filters = [`--filter=...[${base}]`]
// The browser suites live outside the app that runs them.
if (touches(/^tests\/web\//)) filters.push('--filter=@thestralui/test-app')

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
for (const [platform, pattern] of [
  ['ios', ios],
  ['android', android],
] as const) {
  if (!bothPhones && !touches(pattern)) continue
  steps.push([
    `${platform} tests`,
    ['bun', 'run', '--cwd', 'apps/harness', `detox:run:${platform}`],
    // The runner does not notice edited Swift or Kotlin.
    { FORCE_BUILD: '1' },
  ])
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
