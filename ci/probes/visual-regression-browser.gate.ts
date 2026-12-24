import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter'
import { browserMatrixProjects } from '../../code/test-app/browser-matrix-setup'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'

export default {
  name: 'visual-regression-browser',
  description:
    'Run the full non-animated test-app roster on Chromium, Firefox and WebKit.',
  async run() {
    const projects = browserMatrixProjects()
    const testApp = resolve('code/test-app')
    const temp = await mkdtemp(join(tmpdir(), 'thestralui-browser-matrix-'))
    const reportPath = join(temp, 'results.json')
    try {
      const run = spawnSync(
        'node',
        [
          require.resolve('@playwright/test/cli'),
          'test',
          ...Object.keys(projects).map((name) => '--project=' + name),
          '--forbid-only',
          '--retries=0',
          '--update-snapshots=none',
          '--reporter=json',
          '--output',
          join(temp, 'artifacts'),
        ],
        {
          cwd: testApp,
          env: {
            ...process.env,
            NODE_ENV: 'test',
            VISUAL_REGRESSION_BROWSER_GATE: '1',
            PLAYWRIGHT_JSON_OUTPUT_FILE: reportPath,
          },
          encoding: 'utf8',
        }
      )
      if (run.error) throw run.error
      if (run.signal) throw Error('Playwright terminated with ' + run.signal)
      let report: JSONReport
      try {
        report = JSON.parse(await readFile(reportPath, 'utf8'))
      } catch {
        throw Error(
          run.stderr || run.stdout || 'Playwright did not produce its JSON report'
        )
      }
      if (report.errors.length)
        throw Error(report.errors.map((e) => e.message).join('\n'))
      if (run.status !== 0 && !report.stats.unexpected)
        throw Error(run.stderr || 'Playwright did not finish')

      const cases = new Map<string, Set<string>>()
      const files = new Set<string>()
      const violations: Violation[] = []
      function visit(suite: JSONReportSuite, parents: string[]) {
        for (const spec of suite.specs) {
          const title = [...parents, spec.title].join(' › ')
          const key = spec.file + ' › ' + title
          const seen = cases.get(key) ?? new Set<string>()
          cases.set(key, seen)
          files.add(spec.file)
          for (const test of spec.tests) {
            const engine = projects[test.projectName]
            if (!engine || seen.has(engine))
              throw Error('Unexpected or duplicate project for ' + key)
            seen.add(engine)
            const [result] = test.results
            if (!result || result.status === 'interrupted' || test.results.length !== 1) {
              throw Error(engine + ' did not complete ' + key)
            }
            if (test.status !== 'expected' || result.status !== 'passed') {
              const snippet = engine + ' | ' + title + ' | ' + result.status
              violations.push({
                path: 'code/test-app/tests/' + spec.file,
                line: spec.line,
                rule: 'engine',
                snippet,
                message:
                  snippet + (result.error?.message ? '\n' + result.error.message : ''),
              })
            }
          }
        }
        for (const child of suite.suites ?? []) visit(child, [...parents, child.title])
      }
      for (const suite of report.suites) visit(suite, [])
      if (!cases.size) throw Error('Playwright discovered no browser cases')
      for (const file of new Bun.Glob(
        '**/*.{test,spec}.{ts,tsx,js,jsx,mjs,cjs,mts,cts}'
      ).scanSync(join(testApp, 'tests'))) {
        if (!/\.animated\.test\./.test(file) && !files.has(file))
          throw Error('Browser matrix omitted ' + file)
      }
      for (const [key, seen] of cases) {
        for (const engine of Object.values(projects)) {
          if (!seen.has(engine)) throw Error(engine + ' missing case ' + key)
        }
      }
      if (process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1') {
        const details = violations.map((v) => v.path + ' ' + v.message).join('\n')
        throw Error(
          'PENDING-HOST-RUN: Firefox and WebKit. Chromium: ' +
            cases.size +
            ' cases, ' +
            violations.length +
            ' findings.' +
            (details ? '\n' + details : '')
        )
      }
      return {
        violations,
        notes: [process.platform + ': ' + cases.size + ' cases × 3 engines'],
      }
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
