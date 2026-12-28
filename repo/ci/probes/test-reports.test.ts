import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  copyFile,
  cp,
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
import { assertNoTestOutputs, testInputs } from './test-outputs'
import {
  browserCases,
  instrumentationCases,
  matchCases,
  stampReport,
  unitCases,
} from './test-report-cases'

const root = resolve(import.meta.dir, '../../..')
const file = 'code/core/style-grammar/src/__tests__/spring.test.ts'

test('the shared test-app server owns its port and preserves a failing shard', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'test-integrity-shared-app-'))
  try {
    await copyFile(
      join(root, 'apps/harness/with-web-server.cjs'),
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

test('the report guard detects ignored and untracked files left by tests', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'test-outputs-'))
  try {
    const write = async (path: string) => {
      const file = join(fixture, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, '')
    }
    await writeFile(
      join(fixture, '.ignore'),
      '*.native.tsx\n.thestralui/\n.simple-package-*/\n'
    )
    await write('code/already-present.native.tsx')
    const before = testInputs(fixture)
    await write('tests/consumers/next-turbopack/node_modules/.vite/results.json')
    expect(() => assertNoTestOutputs(before, fixture)).not.toThrow()
    for (const path of [
      'apps/harness/src/usecases/CompilerExtraction.native.tsx',
      'code/packages/build/__tests__/fixtures/.simple-package-leftover/package.json',
      'code/.thestralui/next-turbopack-leftover/package.json',
      'tests/consumers/next-turbopack/untracked.txt',
      'apps/harness/android/app/src/Stray.kt',
      'apps/harness/ios/Stray.swift',
      'tests/consumers/zero-runtime/public/package.json',
      'tests/consumers/integration/dist/package.json',
    ]) {
      await write(path)
      expect(() => assertNoTestOutputs(before, fixture)).toThrow(path)
      await rm(join(fixture, path))
    }
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
})

async function rejectSuite(source: string, expected: RegExp) {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-reports',
    async (fixture) => {
      const testFile = join(fixture, file)
      await mkdir(dirname(testFile), { recursive: true })
      await mkdir(join(fixture, 'repo/ci/gates'), { recursive: true })
      await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'))
      await writeFile(
        join(fixture, 'code/core/style-grammar/package.json'),
        '{"type":"module"}'
      )
      await writeFile(
        join(fixture, '.ignore'),
        'test-results/\nnode_modules/\nleaked.native.tsx\n'
      )
      await writeFile(
        join(fixture, 'repo/ci/gates/test-roster.json'),
        JSON.stringify({ vitest: { unit: { [file]: ['registered'] } } })
      )
      const header = "import { test, expect } from 'vitest'\n"
      await writeFile(testFile, header + "test('registered', () => expect(1).toBe(1))\n")
      const clean = runFixtureGate(fixture, ['test-reports'])
      await writeFile(testFile, header + source)
      proveGateRejection(
        'test-reports',
        clean,
        runFixtureGate(fixture, ['test-reports']),
        expected
      )
    }
  )
}

test('a real Vitest case that passes only on retry fails the report gate', async () => {
  await rejectSuite(
    "let attempt = 0\ntest('registered', { retry: 1 }, () => expect(++attempt).toBe(2))\n",
    /Retried or repeated case/
  )
}, 120_000)

test('a passing suite that leaves an ignored source file fails the report gate', async () => {
  await rejectSuite(
    "import { writeFileSync } from 'node:fs'\ntest('registered', () => writeFileSync('leaked.native.tsx', ''))\n",
    /Tests left files under workspace roots:\s+code\/core\/style-grammar\/leaked\.native\.tsx/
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

function detoxReport(path: string) {
  const entry = {
    ancestorTitles: ['native'],
    title: 'mounted',
    status: 'passed',
    failureMessages: [],
    invocations: 1,
    retryReasons: [] as string[],
  }
  return {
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
    testResults: [{ name: path, status: 'passed', assertionResults: [entry] }],
  }
}

test('Android instrumentation requires an uninterrupted pass for each registered method', () => {
  const file = 'src/androidTest/java/demo/ControlsTest.java'
  const roster = { android: { [file]: ['opens'] } }
  const event = (code: number, method = 'opens') =>
    [
      'INSTRUMENTATION_STATUS: class=demo.ControlsTest',
      'INSTRUMENTATION_STATUS: current=1',
      'INSTRUMENTATION_STATUS: id=AndroidJUnitRunner',
      'INSTRUMENTATION_STATUS: test=' + method,
      'INSTRUMENTATION_STATUS_CODE: ' + code,
    ].join('\n')
  const check = (...events: string[]) => {
    const report = [...events, 'OK (1 test)', 'INSTRUMENTATION_CODE: -1'].join('\n')
    return matchCases('instrumentation', roster, instrumentationCases(report, [file]))
  }
  expect(check(event(1), event(0))).toEqual([])
  expect(() => check(event(0))).toThrow('Missing start')
  expect(() => check(event(1))).toThrow('Incomplete')
  expect(() => check(event(1), event(-3))).toThrow('Unsuccessful')
  expect(() => check(event(1), event(0, 'other'))).toThrow('Mismatched')
  expect(() => check(event(1, 'other'), event(0, 'other'))).toThrow('Unexpected')
  expect(() => check(event(1), event(0), event(1), event(0))).toThrow('index')
})

test('Detox JSON requires the original successful invocation and consistent totals', () => {
  const report = detoxReport(resolve(root, file))
  const entry = report.testResults[0]!.assertionResults[0]!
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

test('iOS Detox inventories the prebuilt project but rejects new Swift files', async () => {
  const prefix = `
bun -e 'import { ensureIOSFolder } from "../../code/packages/native-ci/src/ios-utils"; await ensureIOSFolder()'
bun ../../repo/ci/probes/test-reports.gate.ts capture "$TEST_INTEGRITY_DETOX_REPORT"
`
  const fixture = await mkdtemp(join(tmpdir(), 'detox-prebuild-'))
  const app = join(fixture, 'apps/harness')
  const report = join(fixture, 'test-results/detox-ios.json')
  try {
    for (const folder of ['repo/ci/lib', 'repo/release/lib', 'repo/ci/probes'])
      await cp(join(root, folder), join(fixture, folder), { recursive: true })
    await mkdir(app, { recursive: true })
    await mkdir(join(fixture, 'code/packages'), { recursive: true })
    await symlink(
      join(root, 'code/packages/native-ci'),
      join(fixture, 'code/packages/native-ci')
    )
    await writeFile(join(fixture, '.gitignore'), 'test-results/\nios/\n')
    await writeFile(
      join(fixture, 'npx'),
      `#!/bin/sh
set -eu
test "$*" = "expo prebuild --platform ios --no-install"
mkdir ios
touch ios/Podfile ios/AppDelegate.swift
`,
      { mode: 0o755 }
    )
    // Start with no ios/. Exercise both the prebuild capture and the runner's
    // subsequent ensureIOSFolder call, substituting only Expo and simctl.
    const start = spawnSync(
      'bash',
      [
        '-ec',
        `xcrun() { :; }
${prefix}
bun -e 'import { ensureIOSFolder } from "../../code/packages/native-ci/src/ios-utils"; await ensureIOSFolder()'`,
      ],
      {
        cwd: app,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: fixture + ':' + process.env.PATH,
          SHARD_FILES: '../../tests/e2e/native/native.test.ts',
          TEST_INTEGRITY_DETOX_REPORT: report,
        },
      }
    )
    expect(start.status, start.stderr).toBe(0)
    const { inputs } = await Bun.file(report + '.source.json').json()
    assertNoTestOutputs(inputs, fixture)
    expect(inputs).toContain('apps/harness/ios/Podfile')
    expect(inputs).toContain('apps/harness/ios/AppDelegate.swift')
    await writeFile(join(app, 'ios/Leak.swift'), '')
    expect(() => assertNoTestOutputs(inputs, fixture)).toThrow(
      'Tests left files under workspace roots:\napps/harness/ios/Leak.swift'
    )
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
}, 30_000)

test.each(['detox', 'maestro'])(
  '%s rejects native files left behind between capture and validation',
  async (runner) => {
    const fixture = await mkdtemp(join(tmpdir(), 'native-output-'))
    const app = join(fixture, 'apps/harness')
    const gate = join(fixture, 'repo/ci/probes/test-reports.gate.ts')
    const report = join(fixture, 'test-results', runner)
    const testFile = 'tests/e2e/native/native.test.ts'
    const run = (...args: string[]) =>
      spawnSync(process.execPath, [gate, ...args], { cwd: app, encoding: 'utf8' })
    try {
      for (const folder of ['repo/ci/lib', 'repo/release/lib', 'repo/ci/probes'])
        await cp(join(root, folder), join(fixture, folder), { recursive: true })
      await mkdir(app, { recursive: true })
      await mkdir(join(fixture, 'repo/ci/gates'))
      await writeFile(
        join(fixture, '.gitignore'),
        'test-results/\n*.native.tsx\nandroid/\nios/\n'
      )
      await writeFile(join(app, 'existing.native.tsx'), '')
      await writeFile(join(app, 'flow.yaml'), 'name: mounted\n---\n')
      await writeFile(
        join(fixture, 'repo/ci/gates/test-roster.json'),
        JSON.stringify({ detox: { ios: { [testFile]: ['native > mounted'] } } })
      )
      const before = run('capture', report)
      expect(before.status, before.stderr).toBe(0)
      const args =
        runner === 'detox' ? ['detox', 'ios', report] : ['maestro', 'flow.yaml', report]
      if (runner === 'detox') {
        await writeFile(report, JSON.stringify(detoxReport(testFile)))
        await writeFile(
          report + '.xml',
          '<testsuite><testcase name="native &gt; mounted" file="../../tests/e2e/native/native.test.ts"/></testsuite>'
        )
      } else {
        await writeFile(report, '<testsuite><testcase name="mounted"/></testsuite>')
      }
      const clean = run(...args)
      expect(clean.status, clean.stderr).toBe(0)
      for (const path of [
        'src/usecases/CompilerExtraction.native.tsx',
        'android/app/src/Leak.kt',
        'ios/Leak.swift',
      ]) {
        const leaked = join(app, path)
        await mkdir(dirname(leaked), { recursive: true })
        await writeFile(leaked, '')
        const after = run(...args)
        expect(after.status, after.stderr).toBe(1)
        expect(after.stderr).toContain(
          'Tests left files under workspace roots:\napps/harness/' + path
        )
        await rm(leaked)
      }
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  },
  30_000
)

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
    const kitchenConfig = join(root, 'tests/e2e/native/jest.config.js')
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
