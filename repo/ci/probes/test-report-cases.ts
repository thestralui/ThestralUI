import assert from 'node:assert/strict'
import { relative, resolve } from 'node:path'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Runner } from './roster-suites'

export function stampReport(
  report: Record<string, unknown>,
  revision: { commit: string; tree: string }
) {
  if (Object.hasOwn(report, 'revision'))
    assert.deepEqual(report.revision, revision, 'Conflicting JSON report revision')
  report.revision = revision
}

export interface ReportCase {
  project: string
  file: string
  name: string
  skipped: boolean
  expectedFailure?: boolean
}

export type ProjectRoster = Record<string, Record<string, string[]>>

// AndroidJUnitRunner emits one start and one terminal status per method with
// "am instrument -w -r". A successful process exit alone can include skips.
export function instrumentationCases(output: string, files: string[]) {
  const cases: ReportCase[] = []
  const fields = new Map<string, string>()
  let running: string | undefined
  for (const line of output.split(/\r?\n/)) {
    const field = /^INSTRUMENTATION_STATUS: (\w+)=(.*)$/.exec(line)
    if (field) fields.set(field[1]!, field[2]!)
    if (!line.startsWith('INSTRUMENTATION_STATUS_CODE:')) continue
    const name = title(fields.get('test'))
    const suffix = '/java/' + title(fields.get('class')).replaceAll('.', '/') + '.java'
    const file = files.find((path) => path.endsWith(suffix))
    assert(file, 'Unregistered instrumentation class ' + suffix)
    const id = file + '#' + name
    assert.equal(fields.get('id'), 'AndroidJUnitRunner')
    assert.equal(fields.get('current'), String(cases.length + 1), 'Unexpected test index')
    if (!running) {
      assert.equal(line, 'INSTRUMENTATION_STATUS_CODE: 1', 'Missing start for ' + id)
      running = id
    } else {
      assert.equal(running, id, 'Mismatched instrumentation result')
      assert.equal(line, 'INSTRUMENTATION_STATUS_CODE: 0', 'Unsuccessful case ' + id)
      cases.push({ project: 'android', file, name, skipped: false })
      running = undefined
    }
    fields.clear()
  }
  assert(!running && cases.length && !fields.size, 'Incomplete instrumentation run')
  const summary = output
    .trimEnd()
    .match(/OK \((\d+) tests?\)\s+INSTRUMENTATION_CODE: -1$/)
  assert.equal(Number(summary?.[1]), cases.length, 'Incorrect instrumentation summary')
  return cases
}

function object(value: unknown): Record<string, unknown> {
  assert(
    value && typeof value === 'object' && !Array.isArray(value),
    'Expected report object'
  )
  return value as Record<string, unknown>
}

function items(value: unknown) {
  assert(Array.isArray(value), 'Expected report array')
  return value.map(object)
}

function title(value: unknown): string {
  assert(typeof value === 'string' && value.trim(), 'Missing title or file')
  return value
}

function repoFile(root: string, dir: string, path: unknown) {
  const file = relative(root, resolve(dir, title(path)))
  assert(
    file && file !== '..' && !file.startsWith('../'),
    'File outside repository: ' + path
  )
  return file
}

function zeroRetries(result: Record<string, unknown>) {
  for (const key of ['retry', 'retryCount', 'repeatCount'])
    if (key in result) assert.equal(result[key], 0, 'Retried or repeated case')
  if ('retryReasons' in result)
    assert.deepEqual(result.retryReasons, [], 'Case has retry reasons')
  if ('flaky' in result) assert.equal(result.flaky, false, 'Flaky case')
}

export function unitCases(
  input: unknown,
  root: string,
  runner: 'vitest' | 'detox',
  project: string
) {
  const report = object(input)
  assert.equal(report.success, true, runner + ' failed')
  assert.equal(report.numFailedTests, 0, 'Failed cases')
  assert.equal(report.numFailedTestSuites, 0, 'Failed suites')
  assert(report.wasInterrupted !== true, 'Interrupted test run')
  assert(
    typeof report.numPassedTestSuites === 'number' &&
      typeof report.numPendingTestSuites === 'number' &&
      Number.isSafeInteger(report.numPassedTestSuites) &&
      report.numPassedTestSuites >= 0 &&
      Number.isSafeInteger(report.numPendingTestSuites) &&
      report.numPendingTestSuites >= 0 &&
      report.numTotalTestSuites ===
        report.numPassedTestSuites + report.numPendingTestSuites,
    'Incorrect test suite counts'
  )
  const cases: ReportCase[] = []
  let todo = 0
  for (const suite of items(report.testResults)) {
    const file = repoFile(root, root, suite.name)
    assert(
      ['passed', 'focused', 'skipped'].includes(String(suite.status)) && !suite.message,
      file + ': unsuccessful suite'
    )
    const results = items(suite.assertionResults)
    assert(results.length, file + ': empty suite')
    for (const test of results) {
      assert(Array.isArray(test.ancestorTitles), 'Missing suite titles')
      // Vitest includes an empty file-suite title on some top-level cases.
      const names = [
        ...test.ancestorTitles.filter((name) => name !== '').map(title),
        title(test.title),
      ]
      // Vitest's typechecker includes the module path as an outer suite in JSON.
      if (
        runner === 'vitest' &&
        /\.test-d\.[mc]?[jt]sx?$/.test(file) &&
        object(test.meta).typecheck === true &&
        names.length > 1 &&
        file.endsWith('/' + names[0])
      )
        names.shift()
      const name = names.join(' > ')
      const skipped = ['skipped', 'pending', 'todo', 'disabled'].includes(
        String(test.status)
      )
      assert(test.status === 'passed' || skipped, file + ': unsuccessful case ' + name)
      if (test.status === 'todo') todo++
      let expectedFailure = false
      zeroRetries(test)
      if (runner === 'vitest') {
        const meta = object(test.meta)
        zeroRetries(meta)
        expectedFailure = meta.expectedFailure === true
        if (!skipped)
          assert.equal(meta.retryCount, 0, 'Missing first-attempt evidence for ' + name)
      } else if (!skipped) {
        assert.equal(test.invocations, 1, 'Expected exactly one invocation for ' + name)
        assert.deepEqual(
          test.retryReasons,
          [],
          'Missing first-attempt evidence for ' + name
        )
      }
      assert.deepEqual(test.failureMessages, [], file + ': failure messages for ' + name)
      cases.push({ project, file, name, skipped, expectedFailure })
    }
  }
  const skippedCount = cases.filter((c) => c.skipped).length
  assert.equal(report.numTotalTests, cases.length, 'Incorrect total test count')
  assert.equal(
    report.numPassedTests,
    cases.length - skippedCount,
    'Incorrect passed test count'
  )
  assert.equal(report.numTodoTests, todo, 'Incorrect todo count')
  assert.equal(
    report.numPendingTests,
    skippedCount - todo,
    'Incorrect pending test count'
  )
  return cases
}

export function browserCases(input: unknown, root: string, reviewSkips = false) {
  const report = object(input)
  const dir = title(object(report.config).rootDir)
  assert.deepEqual(report.errors, [], 'Browser runner errors')
  const cases: ReportCase[] = []
  function visit(value: unknown, parents: string[], top: boolean) {
    for (const suite of items(value)) {
      const ancestors = top ? [] : [...parents, title(suite.title)]
      for (const spec of items(suite.specs)) {
        const name = [...ancestors, title(spec.title)].join(' > ')
        const file = repoFile(root, dir, spec.file)
        for (const test of items(spec.tests)) {
          const project = test.projectName === '' ? 'chromium' : title(test.projectName)
          const results = items(test.results)
          const skipped = test.status === 'skipped'
          if (reviewSkips)
            assert(
              skipped && test.expectedStatus === 'skipped',
              'Reviewed browser case is no longer declared skipped: ' + name
            )
          assert.equal(results.length, 1, 'Expected exactly one attempt for ' + name)
          const result = results[0]!
          assert.equal(result.retry, 0, 'Retried case ' + name)
          assert.deepEqual(result.errors, [], 'Case errors for ' + name)
          assert(
            skipped
              ? result.status === 'skipped' &&
                  ['passed', 'skipped'].includes(String(test.expectedStatus))
              : test.expectedStatus === 'passed' &&
                  test.status === 'expected' &&
                  result.status === 'passed',
            file + ': unexpected, failed or flaky case ' + name
          )
          cases.push({ project, file, name, skipped })
        }
      }
      if (suite.suites !== undefined) visit(suite.suites, ancestors, false)
    }
  }
  visit(report.suites, [], true)
  if (!reviewSkips)
    for (const project of new Set(cases.map((test) => test.project))) {
      assert(
        cases.some((test) => test.project === project && !test.skipped),
        'No passes for project ' + project
      )
    }
  const stats = object(report.stats)
  const skippedCount = cases.filter((c) => c.skipped).length
  assert.equal(
    stats.expected,
    cases.length - skippedCount,
    'Incorrect browser pass count'
  )
  assert.equal(stats.skipped, skippedCount, 'Incorrect browser skip count')
  assert.equal(stats.flaky, 0, 'Flaky browser suite')
  assert.equal(stats.unexpected, 0, 'Unexpected browser suite')
  return cases
}

export function matchCases(
  runner: Runner,
  expected: ProjectRoster,
  cases: ReportCase[],
  reviewSkips = false
) {
  const key = (project: string, file: string, name: string) =>
    JSON.stringify([project, file, name])
  const required = new Set<string>()
  for (const [project, files] of Object.entries(expected)) {
    assert(Object.keys(files).length, 'Empty registered project ' + project)
    for (const [file, names] of Object.entries(files)) {
      assert(Array.isArray(names) && names.length, 'Empty registered suite ' + file)
      for (const name of names) {
        const id = key(project, file, title(name))
        assert(!required.has(id), 'Duplicate roster case ' + id)
        required.add(id)
      }
    }
  }
  assert(required.size, 'Empty expected ' + runner + ' roster')
  const passedProjects = new Set<string>()
  const violations: Violation[] = []
  for (const { project, file, name, skipped, expectedFailure } of cases) {
    const id = key(project, file, name)
    assert(required.delete(id), 'Unexpected or duplicate case ' + id)
    if (skipped)
      violations.push({
        path: file,
        rule: 'skip-' + runner + '-' + project,
        snippet: name,
      })
    else if (expectedFailure)
      violations.push({
        path: file,
        rule: 'expected-failure-' + runner + '-' + project,
        snippet: name,
      })
    else passedProjects.add(project)
  }
  assert.equal(
    required.size,
    0,
    'Missing registered case ' + required.values().next().value
  )
  if (reviewSkips)
    assert(
      runner === 'playwright' && cases.every((test) => test.skipped),
      'Expected only reviewed browser skips'
    )
  else
    for (const project of Object.keys(expected))
      assert(passedProjects.has(project), 'No passes for project ' + project)
  return violations
}
