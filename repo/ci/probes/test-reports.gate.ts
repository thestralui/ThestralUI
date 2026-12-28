import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import {
  compare,
  fingerprint,
  loadBaseline,
  type BaselineEntry,
  type Violation,
} from '../lib/exceptions'
import { sourceRevision } from '../../release/lib/source-revision.mjs'
import { rosterSuites, type Runner } from './roster-suites'
import { assertNoTestOutputs, testInputs } from './test-outputs'
import { buildNextFixture } from './visual-regression-next.gate'
import {
  browserCases,
  instrumentationCases,
  stampReport,
  matchCases,
  unitCases,
  type ProjectRoster,
  type ReportCase,
} from './test-report-cases'
import type { Gate } from './run'

const representative = 'code/core/style-grammar/src/__tests__/spring.test.ts'
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

function expectedCases(
  root: string,
  runner: Runner,
  files: string[],
  selectedProject?: string
) {
  const roster: ProjectRoster = json(join(root, 'repo/ci/gates/test-roster.json'))[runner]
  assert(roster && typeof roster === 'object', 'Missing registered ' + runner)
  const selected: ProjectRoster = {}
  const found = new Set<string>()
  for (const [project, entries] of Object.entries(roster)) {
    if (selectedProject && project !== selectedProject) continue
    for (const [file, names] of Object.entries(entries)) {
      if (files.length && !files.includes(file)) continue
      ;(selected[project] ??= {})[file] = names
      found.add(file)
    }
  }
  for (const file of files)
    assert(found.has(file), 'Unregistered ' + runner + ' file ' + file)
  return selected
}

async function enforceSkips(
  root: string,
  runner: Runner,
  expected: ProjectRoster,
  violations: Violation[]
) {
  const baseline = await loadBaseline('test-reports', root)
  const entries = baseline.entries.filter((row) =>
    Object.entries(expected).some(
      ([project, files]) =>
        ['skip', 'expected-failure'].some(
          (kind) => row.rule === kind + '-' + runner + '-' + project
        ) && Object.hasOwn(files, row.path)
    )
  )
  const diff = compare(violations, { ...baseline, entries })
  for (const [kind, rows] of Object.entries(diff))
    assert(!rows.length, kind + ' test exceptions: ' + JSON.stringify(rows))
}

function readNativeRevision(root: string, report: string) {
  const { inputs, ...revision } = json(report + '.source.json')
  assert(Array.isArray(inputs), 'Missing native test input snapshot')
  assertNoTestOutputs(inputs, root)
  assert.deepEqual(revision, sourceRevision(root), 'Report source revision changed')
  return revision
}

function junit(
  report: string,
  cases: { name: string; file?: string }[],
  revision: ReturnType<typeof sourceRevision>
) {
  execFileSync('python3', [join(import.meta.dir, 'test-report-junit.py'), report], {
    input: JSON.stringify({ cases, ...revision }),
    stdio: ['pipe', 'inherit', 'inherit'],
  })
}

function reviewedBrowserCases(root: string, entries: BaselineEntry[]) {
  const reviewed: ProjectRoster = {}
  for (const entry of entries) {
    const project = entry.rule.slice('skip-playwright-'.length)
    const roster = expectedCases(root, 'playwright', [entry.path], project)
    const names = roster[project]![entry.path]!.filter(
      (snippet) =>
        fingerprint({ path: entry.path, rule: entry.rule, snippet }, 1) ===
        entry.fingerprint
    )
    assert.equal(names.length, 1, 'Stale browser skip fingerprint ' + entry.fingerprint)
    const files = (reviewed[project] ??= {})
    ;(files[entry.path] ??= []).push(names[0]!)
  }
  return reviewed
}

function runBunTests(root: string, files: string[]) {
  const expected = expectedCases(root, 'bun', files)
  const registered = Object.entries(expected.unit!).flatMap(([file, names]) =>
    names.map((name) => ({ file, name }))
  )
  const revision = sourceRevision(root)
  const inputs = testInputs(root)
  const report = join(reportDirectory(root, 'bun'), 'tests.xml')
  execFileSync(
    'bun',
    [
      'test',
      '--retry=0',
      '--reporter=junit',
      '--reporter-outfile',
      report,
      ...Object.keys(expected.unit!),
    ],
    { cwd: root, stdio: 'inherit' }
  )
  assertNoTestOutputs(inputs, root)
  assert.deepEqual(sourceRevision(root), revision, 'Source changed during Bun tests')
  junit(report, registered, revision)
  return 'bun: ' + registered.length + ' cases in ' + report
}

type ReportRunner = 'vitest' | 'playwright'

function suitePlan(
  root: string,
  runner: ReportRunner,
  files: string[],
  expected: ProjectRoster
) {
  return rosterSuites(root)
    .filter((suite) => suite.runner === runner)
    .flatMap((suite) => {
      const configuredBrowser = runner === 'playwright' && suite.playwrightConfig
      const packagePath = relative(root, suite.cwd)
      const registered =
        configuredBrowser && !suite.files.length
          ? [
              ...new Set(
                Object.values(expected).flatMap((project) =>
                  Object.keys(project).filter((file) =>
                    file.startsWith(packagePath + '/')
                  )
                )
              ),
            ]
          : suite.files
      const selected = registered.filter((file) => !files.length || files.includes(file))
      return selected.length ? [{ suite, packagePath, selected, configuredBrowser }] : []
    })
}

type PlannedSuite = ReturnType<typeof suitePlan>[number]
type Shard = { current: number; total: number }
type Evidence = { suite: PlannedSuite; raw: string }

function parseShard(value: string) {
  const match = /^(\d+)\/(\d+)$/.exec(value)
  assert(match, 'Expected shard index/total')
  const current = Number(match[1])
  const total = Number(match[2])
  assert(Number.isSafeInteger(total) && current >= 1 && current <= total)
  return { current, total }
}

function assignments(plan: PlannedSuite[], shard: Shard) {
  let next = 0
  return plan.flatMap((suite) => {
    // Only the large suites need multiple workers. Run each smaller fixture and
    // its build once without starting its servers on every machine.
    if (['tests/web', 'tests/visual'].includes(suite.packagePath))
      return [{ ...suite, slice: shard.current + '/' + shard.total }]
    return next++ % shard.total === shard.current - 1 ? [{ ...suite, slice: '1/1' }] : []
  })
}

function planBrowsers(root: string) {
  return suitePlan(root, 'playwright', [], expectedCases(root, 'playwright', []))
}

function checksum(file: string) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

function reportDirectory(root: string, prefix: string) {
  const directory = join(root, 'test-results/integrity')
  mkdirSync(directory, { recursive: true })
  return mkdtempSync(join(directory, prefix + '-'))
}

// A suite without a Playwright config runs one unnamed default project, which reports
// label "chromium"; passing --project=chromium there selects nothing.
function hasPlaywrightConfig(cwd: string, options: string[]) {
  return (
    options.some((arg) => arg === '--config' || arg.startsWith('--config=')) ||
    ['ts', 'mts', 'js', 'mjs', 'cjs'].some((ext) =>
      existsSync(join(cwd, 'playwright.config.' + ext))
    )
  )
}

function executeSuites(
  root: string,
  runner: ReportRunner,
  files: string[],
  plan: (PlannedSuite & { slice?: string })[],
  reviewed?: ProjectRoster,
  shard?: Shard
) {
  const revision = sourceRevision(root)
  const inputs = testInputs(root)
  const reports = reportDirectory(root, runner)
  const archive = join(root, 'test-results/integrity/test-integrity-shard')
  if (shard) mkdirSync(archive)
  const evidence: Evidence[] = []
  const manifest: { suite: string; testDir: string; digest: string }[] = []
  const failures: string[] = []
  let count = 0
  for (const entry of plan) {
    const { suite, packagePath, configuredBrowser, selected } = entry
    const options = suite.args.filter(
      (arg) => !suite.files.includes(relative(root, resolve(suite.cwd, arg)))
    )
    const raw = join(reports, ++count + '.json')
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: 'test',
      ...suite.env,
      CI: '1',
      GETCSS_BENCH_OUT: join(reports, 'getcss-bench.txt'),
    }
    if (!shard || (packagePath !== 'tests/web' && packagePath !== 'tests/visual'))
      delete env.TEST_INTEGRITY_TEST_APP_ORIGIN
    const args = [
      ...options,
      ...(configuredBrowser && !files.length
        ? []
        : selected.map((file) => relative(suite.cwd, join(root, file)))),
    ]
    if (runner === 'vitest')
      args.unshift(
        'run',
        '--retry=0',
        '--maxWorkers=2',
        '--reporter',
        join(import.meta.dir, 'vitest-report.ts'),
        '--outputFile',
        raw
      )
    else {
      args.unshift(
        'test',
        '--retries=0',
        '--fail-on-flaky-tests',
        shard ? '--reporter=json,blob' : '--reporter=json'
      )
      // The twelve Studio runners share a host. Additional browser processes
      // per shard can starve frame sampling and timed gestures.
      if (entry.slice) args.push('--shard=' + entry.slice, '--workers=1')
      // Keep each suite's output cleanup away from the raw reports.
      args.push('--output', join(reports, 'suite-' + count))
      if (reviewed) {
        const titles = new Set<string>()
        const configured = hasPlaywrightConfig(suite.cwd, options)
        const escape = (text: string) => text.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')
        for (const [project, entries] of Object.entries(reviewed)) {
          const names = selected.flatMap((file) => entries[file] ?? [])
          if (!names.length) continue
          if (configured) args.push('--project=' + project)
          // Playwright greps "project file describe title", so tie each reviewed title to the
          // project it skips in; a case reviewed for one driver must not rerun under another.
          for (const name of names)
            titles.add(
              (configured ? '(?:^| )' + escape(project) + ' .*' : '') +
                escape(name.replaceAll(' > ', ' '))
            )
        }
        args.push('--grep', '(?:' + [...titles].join('|') + ')$')
      }
      Object.assign(env, {
        PLAYWRIGHT_JSON_OUTPUT_FILE: raw,
        ...(shard && { PLAYWRIGHT_BLOB_OUTPUT_FILE: join(archive, count + '.zip') }),
        TEST_INTEGRITY_SCREENSHOTS_DIR: join(reports, 'screenshots'),
      })
    }
    const nativeVitest =
      runner === 'vitest' &&
      ['tests/packed-consumers/v3-canary', 'tests/registry/blank-expo'].includes(
        relative(root, suite.cwd)
      )
    // Use the same type-test registrations for collection and compiler reports.
    const typecheck = runner === 'vitest' && options.includes('--typecheck')
    if (typecheck) args.unshift(join(import.meta.dir, 'vitest-registrations.mjs'))
    const command = typecheck
      ? 'node'
      : nativeVitest
        ? join(root, 'node_modules/vitest-native/vitest.mjs')
        : join(root, 'node_modules/.bin', runner)
    // Next writes into the app it serves. The Turbopack suite already creates
    // a disposable app for both the browser server and its unit tests.
    const scratch = [
      'tests/consumers/next-webpack',
      'tests/consumers/next-site',
      'repo/ci/probes/fixtures/next',
    ].includes(packagePath)
      ? // Playwright cleans test-results beside the nearest package.json; the Next
        // fixture has none, so inside this checkout that would be the reports' own root.
        mkdtempSync(
          join(
            packagePath === 'repo/ci/probes/fixtures/next'
              ? realpathSync(tmpdir())
              : reports,
            'fixture-'
          )
        )
      : undefined
    const cwd = scratch ? join(scratch, packagePath) : suite.cwd
    try {
      if (scratch) {
        mkdirSync(dirname(cwd), { recursive: true })
        cpSync(suite.cwd, cwd, {
          recursive: true,
          filter: (file) =>
            !['node_modules', '.next', '.thestralui', 'test-results'].includes(
              basename(file)
            ),
        })
        mkdirSync(join(scratch, 'code'), { recursive: true })
        symlinkSync(join(root, 'code/core'), join(scratch, 'code/core'), 'dir')
        if (packagePath === 'tests/consumers/next-webpack') {
          mkdirSync(join(scratch, 'repo/ci/lib'), { recursive: true })
          const helper = 'repo/ci/lib/test-workspace.ts'
          symlinkSync(join(root, helper), join(scratch, helper), 'file')
        }
        const modules = join(
          packagePath === 'repo/ci/probes/fixtures/next' ? root : suite.cwd,
          'node_modules'
        )
        if (existsSync(modules)) symlinkSync(modules, join(cwd, 'node_modules'), 'dir')
        Object.assign(env, { TEST_INTEGRITY_NEXT_FIXTURE_SOURCE: suite.cwd })
      }
      const production = { ...env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' }
      if (packagePath === 'repo/ci/probes/fixtures/next') {
        // The fixture starts `node_modules/next` from a production build, as visual-regression-next does.
        buildNextFixture(root, { cwd, env: production, stdio: 'inherit' })
      }
      if (packagePath === 'apps/starters/expo-next/apps/next') {
        // Link the starter's design workspace as its own install would, then build what `next start` serves.
        const starter = resolve(suite.cwd, '../..')
        const design = join(starter, 'node_modules/@starter/design')
        mkdirSync(dirname(design), { recursive: true })
        if (!existsSync(design)) symlinkSync('../../packages/design', design, 'dir')
        execFileSync('bun', ['run', 'generate:css'], {
          cwd: starter,
          env,
          stdio: 'inherit',
        })
        execFileSync('bun', ['run', 'build'], {
          cwd: suite.cwd,
          env: production,
          stdio: 'inherit',
        })
      }
      if (relative(root, suite.cwd) === 'tests/conformance/tailwind')
        execFileSync('bun', ['run', 'rivals'], { cwd: suite.cwd, env, stdio: 'inherit' })
      const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' })
      if (result.error) throw result.error
      if (!existsSync(raw))
        throw Error(
          runner + ' produced no report in ' + suite.cwd + ' (exit ' + result.status + ')'
        )
      const report = json(raw)
      if (scratch) {
        const originalPath = (file: string) => {
          const path = relative(cwd, file)
          assert(!path.startsWith('../'), 'Report outside disposable fixture')
          return join(suite.cwd, path)
        }
        if (runner === 'vitest')
          for (const suite of report.testResults) suite.name = originalPath(suite.name)
        else report.config.rootDir = originalPath(report.config.rootDir)
      }
      stampReport(report, revision)
      writeFileSync(raw, JSON.stringify(report) + '\n')
      if (shard) {
        const testDir = relative(root, report.config.rootDir)
        assert(
          testDir !== '..' && !testDir.startsWith('../'),
          'Browser suite outside checkout'
        )
        manifest.push({
          suite: packagePath,
          testDir,
          digest: checksum(join(archive, count + '.zip')),
        })
      }
      evidence.push({ suite: entry, raw })
      assert.equal(result.status, 0, runner + ' failed in ' + suite.cwd + ': ' + raw)
    } catch (error) {
      const message = suite.cwd + ': ' + (error instanceof Error ? error.message : error)
      failures.push(message)
      console.error(message)
    } finally {
      if (scratch) rmSync(scratch, { recursive: true, force: true })
    }
  }
  assertNoTestOutputs(inputs, root)
  assert.deepEqual(sourceRevision(root), revision, 'Source changed during test execution')
  if (shard)
    writeFileSync(
      join(archive, 'shard.json'),
      JSON.stringify({ shard, revision, suites: manifest }) + '\n'
    )
  if (failures.length) throw Error(failures.join('\n'))
  return { evidence, revision, reports }
}

function validate(
  root: string,
  runner: ReportRunner,
  expected: ProjectRoster,
  result: ReturnType<typeof executeSuites>,
  filtered: boolean,
  reviewed?: ProjectRoster
) {
  const cases: ReportCase[] = []
  for (const { suite, raw } of result.evidence) {
    const report = json(raw)
    assert.deepEqual(report.revision, result.revision, 'Report source revision changed')
    const executions =
      runner === 'vitest'
        ? unitCases(report, root, runner, 'unit')
        : browserCases(report, root, !!reviewed)
    if (runner === 'playwright' && !reviewed && (filtered || !suite.configuredBrowser))
      matchCases(runner, expectedCases(root, runner, suite.selected), executions)
    cases.push(...executions)
  }
  const violations = matchCases(runner, expected, cases, !!reviewed)
  const { revision, reports, evidence } = result
  const notes = [
    `${reviewed ? 'Reviewed browser skip exceptions' : runner}: ${cases.length} cases, ${evidence.length} reports in ${reports}; commit=${revision.commit} tree=${revision.tree}`,
  ]
  return { expected, violations, notes }
}

async function collect(
  root: string,
  runner: ReportRunner,
  files: string[],
  reviewed?: ProjectRoster
) {
  const expected = reviewed ?? expectedCases(root, runner, files)
  const plan = suitePlan(root, runner, files, expected)
  const result = executeSuites(root, runner, files, plan, reviewed)
  return validate(root, runner, expected, result, !!files.length, reviewed)
}

async function mergeBrowsers(root: string, total: number, input: string) {
  assert(Number.isSafeInteger(total) && total >= 1, 'Invalid shard count')
  const revision = sourceRevision(root)
  const plan = planBrowsers(root)
  const reports = reportDirectory(root, 'playwright-merged')
  const evidence: Evidence[] = []
  const failed: string[] = []
  const dirs = new Map<string, string>()
  assert.equal(readdirSync(input).length, total, 'Incorrect number of shard artifacts')
  for (let current = 1; current <= total; current++) {
    const shard = { current, total }
    const directory = join(input, 'test-integrity-browser-' + current)
    const manifest = json(join(directory, 'shard.json'))
    assert.deepEqual(manifest.revision, revision, 'Shard source revision changed')
    assert.deepEqual(manifest.shard, shard, 'Incorrect shard identity')
    const expected = assignments(plan, shard)
    assert.deepEqual(
      manifest.suites.map((s: { suite: string }) => s.suite),
      expected.map((s) => s.packagePath),
      'Incorrect suite list'
    )
    for (const [i, suite] of expected.entries()) {
      const record = manifest.suites[i]
      const blob = join(directory, i + 1 + '.zip')
      assert.equal(checksum(blob), record.digest, 'Incorrect shard archive')
      const suiteDir = join(reports, suite.packagePath)
      mkdirSync(suiteDir, { recursive: true })
      cpSync(blob, join(suiteDir, current + '.zip'))
      assert(typeof record.testDir === 'string')
      const dir = resolve(root, record.testDir)
      assert.equal(relative(root, dir), record.testDir)
      assert(record.testDir !== '..' && !record.testDir.startsWith('../'))
      if (dirs.has(suite.packagePath)) assert.equal(dirs.get(suite.packagePath), dir)
      dirs.set(suite.packagePath, dir)
    }
  }
  for (const [index, suite] of plan.entries()) {
    const directory = join(reports, suite.packagePath)
    const testDir = dirs.get(suite.packagePath)
    assert(testDir, 'Missing browser suite ' + suite.packagePath)
    // Different runners and disposable Next fixtures have different absolute roots.
    const config = join(directory, 'merge.config.cjs')
    writeFileSync(config, 'module.exports = ' + JSON.stringify({ testDir }) + '\n')
    const raw = join(reports, index + 1 + '.json')
    const merged = spawnSync(
      join(root, 'node_modules/.bin/playwright'),
      ['merge-reports', '--config', config, '--reporter=json', directory],
      {
        cwd: root,
        env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: raw },
        stdio: 'inherit',
      }
    )
    // Playwright writes a complete report and exits 1 when a case fails.
    // Retain the other suites' evidence before enforcing that verdict.
    const hasReport = existsSync(raw)
    if (merged.status !== 0 || !hasReport)
      failed.push(
        suite.packagePath +
          ': ' +
          (merged.error?.message ?? merged.signal ?? merged.status)
      )
    if (!hasReport) continue
    const report = json(raw)
    stampReport(report, revision)
    writeFileSync(raw, JSON.stringify(report) + '\n')
    evidence.push({ suite, raw })
  }
  assert.deepEqual(sourceRevision(root), revision, 'Source changed while merging reports')
  const expected = expectedCases(root, 'playwright', [])
  const result = validate(
    root,
    'playwright',
    expected,
    { reports, revision, evidence },
    false
  )
  await enforceSkips(root, 'playwright', result.expected, result.violations)
  console.log(result.notes.join('\n'))
  assert.equal(failed.length, 0, 'Failed Playwright merges: ' + failed.join(', '))
}

export default {
  name: 'test-reports',
  description: 'Validate first-attempt execution against registered case identities.',
  async run() {
    const root = process.cwd()
    const { entries } = await loadBaseline('test-reports', root)
    const unitFiles = new Set([representative])
    const browserFiles = new Set<string>()
    for (const entry of entries) {
      if (['skip-vitest-unit', 'expected-failure-vitest-unit'].includes(entry.rule))
        unitFiles.add(entry.path)
      else if (entry.rule.startsWith('skip-playwright-')) browserFiles.add(entry.path)
      else
        throw Error(
          'Native skip exceptions require first-attempt execution for each registered device'
        )
    }
    const result = await collect(root, 'vitest', [...unitFiles])
    // Probe the docs here. The gate's own Bun tests run separately against fixtures.
    const docs = rosterSuites(root)
      .filter((suite) => suite.runner === 'bun')
      .flatMap((suite) =>
        suite.files.filter((file) => file.startsWith('apps/docs-site/'))
      )
    if (docs.length) result.notes.push(runBunTests(root, docs))
    if (browserFiles.size) {
      const reviewed = reviewedBrowserCases(
        root,
        entries.filter((entry) => entry.rule.startsWith('skip-playwright-'))
      )
      const browser = await collect(root, 'playwright', [...browserFiles], reviewed)
      result.violations.push(...browser.violations)
      result.notes.push(...browser.notes)
    }
    return result
  },
} satisfies Gate

if (import.meta.main) {
  const [command, arg, report, ...rest] = process.argv.slice(2)
  const root = resolve(import.meta.dir, '../../..')
  try {
    if (command === 'run' && (arg === 'vitest' || arg === 'playwright')) {
      const files = report ? [report, ...rest] : []
      const result = await collect(root, arg, files)
      await enforceSkips(root, arg, result.expected, result.violations)
      console.log(result.notes.join('\n'))
    } else if (command === 'run' && arg === 'bun') {
      console.log(runBunTests(root, report ? [report, ...rest] : []))
    } else if (command === 'capture' && arg && !report) {
      assert(
        !existsSync(arg) && !existsSync(arg + '.xml'),
        'Pre-existing native report ' + arg
      )
      mkdirSync(dirname(arg), { recursive: true })
      // Native runners execute between separate capture and validation commands.
      const snapshot = { ...sourceRevision(root), inputs: testInputs(root) }
      writeFileSync(arg + '.source.json', JSON.stringify(snapshot) + '\n', {
        flag: 'wx',
      })
    } else if (command === 'instrumentation' && arg) {
      const revision = readNativeRevision(root, arg)
      const files = report ? [report, ...rest] : []
      const expected = expectedCases(root, 'instrumentation', files, 'android')
      const cases = instrumentationCases(
        readFileSync(arg, 'utf8'),
        Object.keys(expected.android!)
      )
      const violations = matchCases('instrumentation', expected, cases)
      await enforceSkips(root, 'instrumentation', expected, violations)
      console.log(
        `Android instrumentation: ${cases.length} cases; commit=${revision.commit} tree=${revision.tree}`
      )
    } else if (command === 'detox' && (arg === 'ios' || arg === 'android') && report) {
      const revision = readNativeRevision(root, report)
      const files = rest.map((file) =>
        relative(root, resolve(root, 'apps/harness', file))
      )
      const expected = expectedCases(root, 'detox', files, arg)
      const data = json(report)
      stampReport(data, revision)
      const cases = unitCases(data, root, 'detox', arg)
      const violations = matchCases('detox', expected, cases)
      await enforceSkips(root, 'detox', expected, violations)
      junit(
        report + '.xml',
        cases.map((c) => ({ name: c.name, file: relative('apps/harness', c.file) })),
        revision
      )
      writeFileSync(report, JSON.stringify(data) + '\n')
      console.log(
        `Detox ${arg}: ${cases.length} cases; commit=${revision.commit} tree=${revision.tree}`
      )
    } else if (command === 'maestro' && arg && report && !rest.length) {
      const revision = readNativeRevision(root, report)
      // Maestro names a JUnit case after the flow's own `name:` key when it sets one.
      const header = readFileSync(arg, 'utf8').split(/^---$/m)[0]!
      const flow =
        header.match(/^name:\s*['"]?(.+?)['"]?\s*$/m)?.[1] ?? basename(arg, '.yaml')
      junit(report, [{ name: flow }], revision)
      console.log(
        `Maestro ${flow}: 1 case; commit=${revision.commit} tree=${revision.tree}`
      )
    } else if (
      (command === 'plan-playwright' || command === 'shard-playwright') &&
      arg &&
      !report
    ) {
      const shard = parseShard(arg)
      const plan = assignments(planBrowsers(root), shard)
      if (command === 'plan-playwright')
        console.log(JSON.stringify(plan.map((s) => s.packagePath)))
      else executeSuites(root, 'playwright', [], plan, undefined, shard)
    } else if (command === 'merge-playwright' && arg && report && !rest.length) {
      await mergeBrowsers(root, Number(arg), resolve(report))
    } else
      throw Error(
        'Expected run vitest|playwright|bun [files], capture REPORT, instrumentation REPORT [files], detox ios|android REPORT [files], or maestro FLOW REPORT'
      )
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
