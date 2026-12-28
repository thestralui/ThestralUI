import { execFile } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter'
import type { Violation } from '../../repo/ci/lib/exceptions'
import { rosterSuites, type Runner, type Suite } from './roster-suites'
import type { Gate } from './run'

type Projects = Record<string, Record<string, string[]>>
export type Roster = Partial<Record<Runner, Projects>>
type Registration = { file: string; title: string; project: string }
type JestFile = {
  name: string
  assertionResults: { ancestorTitles: string[]; title: string }[]
}
const run = promisify(execFile)
const rosterPath = 'repo/ci/gates/test-roster.json'

async function discoverSuite(suite: Suite, output: string) {
  const require = createRequire(join(suite.cwd, 'package.json'))
  const env = { ...process.env, NODE_ENV: 'test', ...suite.env }
  const options = { cwd: suite.cwd, env, maxBuffer: 32 * 1024 * 1024 }
  const rows: Registration[] = []
  if (suite.runner === 'instrumentation') {
    for (const path of suite.files) {
      const file = resolve(suite.cwd, path)
      const source = await readFile(file, 'utf8')
      for (const match of source.matchAll(
        /@(?:org\.junit\.)?Test\s+public\s+void\s+(\w+)\s*\(/g
      ))
        rows.push({ file, title: match[1]!, project: suite.project })
    }
  } else if (suite.runner === 'bun') {
    // Collect registrations without executing the docs examples or their assertions.
    await run(
      'bun',
      [
        'test',
        '--test-name-pattern=(?!)',
        '--pass-with-no-tests',
        '--reporter=junit',
        '--reporter-outfile',
        output,
        ...suite.files,
      ],
      options
    )
    const { stdout } = await run(
      'python3',
      [join(import.meta.dir, 'test-report-junit.py'), output, '--list'],
      options
    )
    for (const { file, title } of JSON.parse(stdout))
      rows.push({ file: resolve(suite.cwd, file), title, project: suite.project })
  } else if (suite.runner === 'vitest') {
    await run(
      'node',
      [join(import.meta.dir, 'vitest-registrations.mjs'), output, ...suite.args],
      {
        ...options,
        env: { ...env, TEST: 'true', VITEST: 'true' },
      }
    )
    const tests: { file: string; title: string }[] = JSON.parse(
      await readFile(output, 'utf8')
    )
    for (const test of tests) rows.push({ ...test, project: suite.project })
  } else if (suite.runner === 'playwright') {
    const cli = require.resolve('@playwright/test/cli')
    // Configured projects can register cases via shared fixtures or custom testMatch paths.
    const selection = suite.playwrightConfig
      ? suite.args.slice(0, suite.args.length - suite.files.length)
      : suite.args
    await run('node', [cli, 'test', '--list', '--reporter=json', ...selection], {
      ...options,
      env: { ...env, PLAYWRIGHT_JSON_OUTPUT_FILE: output },
    })
    const report: JSONReport = JSON.parse(await readFile(output, 'utf8'))
    if (report.errors.length) throw Error(JSON.stringify(report.errors))
    function visit(group: JSONReportSuite, ancestors: string[]) {
      for (const spec of group.specs) {
        for (const test of spec.tests)
          rows.push({
            file: resolve(report.config.rootDir, spec.file),
            project: test.projectName || 'chromium',
            title: [...ancestors, spec.title].join(' > '),
          })
      }
      for (const child of group.suites ?? []) visit(child, [...ancestors, child.title])
    }
    for (const file of report.suites) visit(file, [])
    for (const project of report.config.projects) {
      if (!rows.some((row) => row.project === (project.name || 'chromium'))) {
        throw Error(
          `Empty Playwright project ${project.name || 'chromium'} in ${suite.cwd}`
        )
      }
    }
  } else {
    // Jest 29 has no collectTests command. A never-matching name registers suites
    // without running their hooks or starting a simulator.
    const config = {
      ...require(join(suite.cwd, '../../tests/e2e/native/jest.config.js')),
      rootDir: suite.cwd,
      testEnvironment: 'node',
      reporters: [],
    }
    delete config.globalSetup
    delete config.globalTeardown
    await run(
      'bun',
      [
        'x',
        '--no-install',
        'jest',
        '--config',
        JSON.stringify(config),
        '--runInBand',
        '--runTestsByPath',
        '--testNamePattern=(?!)',
        '--json',
        '--outputFile',
        output,
        ...suite.args,
      ],
      {
        ...options,
        env: {
          ...env,
          DETOX_CONFIGURATION:
            suite.project === 'ios' ? 'ios.sim.debug' : 'android.emu.ci.debug',
        },
      }
    )
    const report: { success: boolean; testResults: JestFile[] } = JSON.parse(
      await readFile(output, 'utf8')
    )
    if (!report.success) throw Error(`Jest collection failed in ${suite.cwd}`)
    for (const file of report.testResults) {
      for (const test of file.assertionResults)
        rows.push({
          file: file.name,
          project: suite.project,
          title: [...test.ancestorTitles, test.title].join(' > '),
        })
    }
  }
  return rows
}

export async function discoverRoster(root = process.cwd()) {
  root = await realpath(root)
  const suites = rosterSuites(root)
  if (!suites.length) throw Error('No test suites discovered')
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-roster-'))
  const packages = Map.groupBy(suites, (suite) => suite.cwd)
  const queue = [...packages.values()]
  const roster: Roster = {}
  async function collectPackages() {
    for (let group; (group = queue.shift()); ) {
      for (const suite of group) {
        const output = join(dir, suites.indexOf(suite) + '.json')
        const rows = await discoverSuite(suite, output).catch((error) => {
          if (!(error instanceof Error && 'cmd' in error)) throw error
          // Configs and fixtures import built workspace exports even during collection.
          const stderr =
            'stderr' in error && typeof error.stderr === 'string' && error.stderr.trim()
          throw Error(
            `Failed to collect ${suite.runner} tests in ${relative(root, suite.cwd) || '.'}. ` +
              'If workspace outputs are missing, run `bun run build:js` at the repository root.\n' +
              (stderr || error.message)
          )
        })
        const files = new Set<string>()
        for (const { project, file, title } of rows) {
          const path = relative(root, file).split('\\').join('/')
          if (!title || !project || path.startsWith('../') || isAbsolute(path))
            throw Error(`Invalid case in ${file}`)
          const projects = (roster[suite.runner] ??= Object.create(null))
          const cases = (projects[project] ??= Object.create(null))
          ;(cases[path] ??= []).push(title)
          files.add(path)
        }
        for (const file of suite.files) {
          if (!files.has(file))
            throw Error(`No registered cases in ${suite.runner} file ${file}`)
        }
      }
    }
  }
  try {
    const results = await Promise.allSettled([collectPackages(), collectPackages()])
    for (const result of results) if (result.status === 'rejected') throw result.reason
    return roster
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function orderedEntries<T>(record: Record<string, T>) {
  return Object.keys(record)
    .sort()
    .map((key) => [key, record[key]!] as const)
}

function counts(roster: Roster) {
  const found = new Map<string, number>()
  if (!roster || Array.isArray(roster) || typeof roster !== 'object')
    throw Error('Invalid roster')
  for (const [runner, projects] of orderedEntries(roster)) {
    if (
      !['vitest', 'playwright', 'detox', 'bun', 'instrumentation'].includes(runner) ||
      !Object.keys(projects).length
    )
      throw Error(`Invalid roster runner ${runner}`)
    for (const [project, files] of orderedEntries(projects)) {
      if (!project || !Object.keys(files).length)
        throw Error(`Empty roster project ${runner}/${project}`)
      for (const [file, titles] of orderedEntries(files)) {
        if (!Array.isArray(titles) || !titles.length)
          throw Error(`Invalid roster file ${file}`)
        for (const title of titles) {
          if (typeof title !== 'string' || !title.trim())
            throw Error(`Invalid test title in ${file}`)
          const key = JSON.stringify([runner, project, file, title])
          found.set(key, (found.get(key) ?? 0) + 1)
        }
      }
    }
  }
  return found
}

function compareRosters(expected: Roster, actual: Roster) {
  const before = counts(expected)
  const after = counts(actual)
  const violations: Violation[] = []
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const [runner, project, path, title] = JSON.parse(key)
    const snippet = JSON.stringify([runner, project, title])
    const registered = before.get(key) ?? 0
    const discovered = after.get(key) ?? 0
    for (let i = 1; i < Math.max(registered, discovered); i++) {
      violations.push({ path, rule: 'duplicate-case', snippet })
    }
    for (let i = 0; i < Math.abs(registered - discovered); i++) {
      violations.push({
        path,
        rule: registered > discovered ? 'missing-case' : 'unregistered-case',
        snippet,
      })
    }
  }
  return violations
}

export async function recordRoster(root = process.cwd()) {
  const file = join(root, rosterPath)
  const roster = await discoverRoster(root)
  // Serialize the comparison and replacement so another recorder cannot drop new cases.
  const lock = file + '.lock'
  await mkdir(lock)
  try {
    let existing: Roster = {}
    try {
      existing = JSON.parse(await readFile(file, 'utf8'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    const rejected = compareRosters(existing, roster).filter(
      (v) => v.rule !== 'unregistered-case'
    )
    if (rejected.length)
      throw Error(rejected.map((v) => `${v.rule} ${v.path} ${v.snippet}`).join('\n'))
    const sorted = Object.fromEntries(
      orderedEntries(roster).map(([runner, projects]) => [
        runner,
        Object.fromEntries(
          orderedEntries(projects).map(([project, files]) => [
            project,
            Object.fromEntries(
              orderedEntries(files).map(([path, titles]) => [path, titles.sort()])
            ),
          ])
        ),
      ])
    )
    const temporary = join(lock, 'roster.json')
    await writeFile(temporary, JSON.stringify(sorted, null, 2) + '\n')
    await rename(temporary, file)
  } finally {
    await rm(lock, { recursive: true, force: true })
  }
}

export default {
  name: 'test-roster',
  description: 'Check registered cases against the committed roster for each runner.',
  async run() {
    const expected = JSON.parse(await readFile(rosterPath, 'utf8'))
    const actual = await discoverRoster()
    return {
      violations: compareRosters(expected, actual),
      notes: [`${counts(actual).size} case identities discovered`],
    }
  },
} satisfies Gate

if (import.meta.main) {
  if (process.argv.slice(2).join(' ') !== '--record')
    throw Error('Usage: bun ci/probes/test-roster.gate.ts --record')
  await recordRoster()
}
