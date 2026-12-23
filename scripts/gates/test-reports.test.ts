import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  copyFile,
  mkdir,
  mkdtemp,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'
import { browserCases, matchCases, stampReport, unitCases } from './test-report-cases'

const root = resolve(import.meta.dir, '../..')
const file = 'code/core/style-grammar/src/__tests__/spring.test.ts'

test('the shared test-app server owns its port and preserves a failing shard', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'test-integrity-shared-app-'))
  try {
    await copyFile(
      join(root, 'code/test-app/with-web-server.cjs'),
      join(fixture, 'server.cjs')
    )
    await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'))
    await writeFile(join(fixture, 'entry.js'), '')
    await writeFile(join(fixture, 'index.html'), '<div id="root"></div>')
    await writeFile(
      join(fixture, 'webpack.config.js'),
      "module.exports = { mode: 'development', entry: './entry.js', devServer: { static: __dirname, hot: false, client: false } }"
    )
    const originFile = join(fixture, 'used-origin')
    const run = () =>
      spawnSync(
        'node',
        [
          join(fixture, 'server.cjs'),
          'node',
          '-e',
          "require('node:fs').writeFileSync(process.argv[1], process.env.TEST_INTEGRITY_TEST_APP_ORIGIN); process.exit(23)",
          originFile,
        ],
        { cwd: fixture, encoding: 'utf8', timeout: 20_000 }
      )
    expect(run().status).toBe(23)
    const origin = await Bun.file(originFile).text()
    expect(new URL(origin).hostname).toBe('127.0.0.1')
    expect(Number(new URL(origin).port)).toBeGreaterThan(0)
    await expect(fetch(origin)).rejects.toThrow()

    await rm(originFile)
    await writeFile(join(fixture, 'index.html'), 'wrong fixture')
    const invalid = run()
    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain('did not serve its root page')
    expect(await Bun.file(originFile).exists()).toBe(false)
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
}, 60_000)

test('a real Vitest case that passes only on retry fails the report gate', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-reports',
    async (fixture) => {
      const testFile = join(fixture, file)
      await mkdir(dirname(testFile), { recursive: true })
      await mkdir(join(fixture, 'gates'), { recursive: true })
      await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'))
      await writeFile(
        join(fixture, 'code/core/style-grammar/package.json'),
        '{"type":"module"}'
      )
      await writeFile(join(fixture, '.ignore'), 'test-results/\nnode_modules/\n')
      await writeFile(
        join(fixture, 'gates/test-roster.json'),
        JSON.stringify({ vitest: { unit: { [file]: ['registered'] } } })
      )
      const header = "import { test, expect } from 'vitest'\n"
      await writeFile(testFile, header + "test('registered', () => expect(1).toBe(1))\n")
      const clean = runFixtureGate(fixture, ['test-reports'])
      await writeFile(
        testFile,
        header +
          "let attempt = 0\ntest('registered', { retry: 1 }, () => expect(++attempt).toBe(2))\n"
      )
      proveGateRejection(
        'test-reports',
        clean,
        runFixtureGate(fixture, ['test-reports']),
        /Retried or repeated case/
      )
    }
  )
}, 120_000)

test('browser reports require every registered project, title and first attempt', () => {
  const result = { retry: 0, status: 'passed', errors: [] }
  const attempt = {
    projectName: 'webkit',
    status: 'expected',
    expectedStatus: 'passed',
    results: [result],
  }
  const report = {
    config: { rootDir: root },
    errors: [],
    suites: [{ title: file, specs: [{ title: 'registered', file, tests: [attempt] }] }],
    stats: { expected: 1, skipped: 0, unexpected: 0, flaky: 0 },
  }
  const roster = { webkit: { [file]: ['registered'] } }
  const check = () => matchCases('playwright', roster, browserCases(report, root))
  expect(check()).toEqual([])
  attempt.results.push(result)
  expect(check).toThrow('exactly one attempt')
  attempt.results.splice(1)
  attempt.projectName = 'chromium'
  expect(check).toThrow('Unexpected or duplicate')
  attempt.projectName = 'webkit'
  roster.webkit[file].push('missing')
  expect(check).toThrow('Missing registered')
  roster.webkit[file].pop()
  report.suites[0]!.specs.push(report.suites[0]!.specs[0]!)
  report.stats.expected = 2
  expect(check).toThrow('Unexpected or duplicate')
  report.suites[0]!.specs.pop()
  report.stats.expected = 0
  report.stats.skipped = 1
  result.status = attempt.status = 'skipped'
  expect(check).toThrow('No passes for project')
  attempt.expectedStatus = 'skipped'
  expect(
    matchCases('playwright', roster, browserCases(report, root, true), true)
  ).toHaveLength(1)
  attempt.expectedStatus = 'passed'
  expect(() => browserCases(report, root, true)).toThrow('no longer declared skipped')
})

test('Detox JSON requires the original successful invocation and consistent totals', () => {
  const entry = {
    ancestorTitles: ['native'],
    title: 'mounted',
    status: 'passed',
    failureMessages: [],
    invocations: 1,
    retryReasons: [] as string[],
  }
  const report = {
    success: true,
    numFailedTests: 0,
    numFailedTestSuites: 0,
    numPassedTestSuites: 1,
    numPendingTestSuites: 0,
    numTotalTestSuites: 1,
    numPassedTests: 1,
    numPendingTests: 0,
    numTodoTests: 0,
    numTotalTests: 1,
    testResults: [
      { name: resolve(root, file), status: 'passed', assertionResults: [entry] },
    ],
  }
  const check = () => unitCases(report, root, 'detox', 'ios')
  expect(check()[0]?.name).toBe('native > mounted')
  entry.invocations++
  expect(check).toThrow('exactly one invocation')
  entry.invocations--
  entry.retryReasons.push('setup failed')
  expect(check).toThrow('retry reasons')
  entry.retryReasons.pop()
  report.numPassedTests = 0
  expect(check).toThrow('Incorrect passed')
})

test('JUnit rejects skipped, malformed, missing, repeated and failed device cases', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-junit-'))
  const path = join(dir, 'native.xml')
  try {
    const pass = '<testcase name="Alpha" status="SUCCESS"/>'
    const samples = [
      '<testsuite tests="1">' + pass + '</testsuite>',
      '<testsuite tests="1"><testcase name="Alpha"><skipped/></testcase></testsuite>',
      '<testsuite tests="1"><testcase name="Alpha"><failure/></testcase></testsuite>',
      '<testsuite failures="1">' + pass + '</testsuite>',
      '<testsuite commit="different">' + pass + '</testsuite>',
      '<testsuite tree="different">' + pass + '</testsuite>',
      '<testsuite tests="9">' + pass + '</testsuite>',
      '<testsuite>' + pass + pass + '</testsuite>',
      '<testsuite></testsuite>',
      '<testsuite>' + pass,
      '<testsuite><testcase name="Beta"/></testsuite>',
    ]
    const driver = `
import json, runpy, sys
from pathlib import Path
from xml.etree.ElementTree import ParseError
verify = runpy.run_path(sys.argv[1])["verify"]
file = Path(sys.argv[2])
results = []
for sample in json.load(sys.stdin):
    file.write_text(sample)
    try:
        verify(file, {"cases": [{"name": "Alpha"}], "commit": "1", "tree": "2"})
        results.append(True)
    except (ValueError, ParseError):
        results.append(False)
print(json.dumps(results))
`
    const result = spawnSync(
      'python3',
      ['-c', driver, join(import.meta.dir, 'test-report-junit.py'), path],
      { input: JSON.stringify(samples), encoding: 'utf8' }
    )
    expect(result.status, result.stderr).toBe(0)
    expect(JSON.parse(result.stdout)).toEqual(samples.map((_, index) => index === 0))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}, 30_000)

test('pre-existing JSON provenance must identify the captured tree', () => {
  const revision = { commit: 'original', tree: 'tree' }
  const report = {}
  stampReport(report, revision)
  stampReport(report, revision)
  expect(() => stampReport(report, { ...revision, tree: 'other' })).toThrow(
    'Conflicting JSON report revision'
  )
})

test('Jest produces matching first-attempt JSON and native JUnit identities', async () => {
  const fixture = await realpath(
    await mkdtemp(join(tmpdir(), 'thestralui-device-report-'))
  )
  try {
    const file = 'native.test.js'
    const report = join(fixture, 'detox.json')
    const config = join(fixture, 'jest.config.cjs')
    const kitchenConfig = join(root, 'code/test-app/e2e/jest.config.js')
    await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'))
    await writeFile(
      config,
      'module.exports = { watchman: false, reporters: require(' +
        JSON.stringify(kitchenConfig) +
        ').reporters.slice(1) }'
    )
    await writeFile(
      join(fixture, file),
      "describe('Native & web', () => { test('mounts', () => expect(1).toBe(1)) })"
    )
    const result = spawnSync(
      join(root, 'node_modules/.bin/jest'),
      ['--config', config, '--runInBand', '--json', '--outputFile', report, file],
      {
        cwd: fixture,
        env: { ...process.env, TEST_INTEGRITY_DETOX_REPORT: report },
        encoding: 'utf8',
      }
    )
    expect(result.status, result.stderr).toBe(0)
    const cases = unitCases(await Bun.file(report).json(), fixture, 'detox', 'ios')
    expect(cases).toHaveLength(1)
    const check = spawnSync(
      'python3',
      [join(import.meta.dir, 'test-report-junit.py'), report + '.xml'],
      {
        input: JSON.stringify({ cases, commit: 'test-revision', tree: 'test-tree' }),
        encoding: 'utf8',
      }
    )
    expect(check.status, check.stderr).toBe(0)
    expect(await Bun.file(report + '.xml').text()).toContain('tree="test-tree"')
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
}, 120_000)
