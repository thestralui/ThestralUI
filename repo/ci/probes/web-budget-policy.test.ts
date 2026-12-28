import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkDefaultApp } from '../../../tests/perf/web/check-default-app.mjs'
import { checkEntries, packedReferences } from './web-entries.gate'
import {
  readStarterBudgets,
  validateWebBudgets,
  type WebBudgets,
} from './web-size-policy'
import { proveGateRejection, runFixtureGate } from './self-test'

const styled = 'tests/perf/web/styled-view-size-baseline.json'
const starter = 'apps/starters/zero-runtime/size-baseline.json'
const entries = 'tests/perf/web/entry-size-baseline.json'
const bands = 'tests/perf/web/size-bands.json'
const app = 'tests/perf/web/default-app-size-baseline.json'
const runtime = 'tests/perf/web/web-runtime-baseline.json'
const samples = {
  [styled]: { gzip: 31820, ceiling: 31970 },
  [starter]: { thresholds: { jsGzip: 0 }, baseline: { vite: { base: { jsGzip: 42 } } } },
  [entries]: {
    entries: {
      'fixture#Button': { gzip: 80, brotli: 60 },
      'fixture#Text': { gzip: 20, brotli: 16 },
    },
  },
  [bands]: { '@thestralui/button': 'simple' },
  [app]: { libraryGzip: 500, coldGzip: 950 },
  [runtime]: { budgets: { mountP95: { baseline: 20, allowance: 5 } } },
}

async function updateStyledFixture(gzip: number, ceiling: number) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-styled-ratchet-'))
  try {
    const worker = 'tests/perf/web/check-styled-view-size.mts'
    await mkdir(join(root, 'apps/benchmarks/thestralui-bench'), { recursive: true })
    await mkdir(join(root, 'node_modules/.bin'), { recursive: true })
    await cp(worker, join(root, worker))
    for (const path of [
      'repo/ci/lib/budget.mjs',
      'repo/release/lib/source-revision.mjs',
    ]) {
      await mkdir(dirname(join(root, path)), { recursive: true })
      await cp(path, join(root, path))
    }
    await cp('.node-version', join(root, '.node-version'))
    await writeFile(
      join(root, 'node_modules/.bin/vite'),
      `const fs = require('node:fs')
       const assets = process.argv[process.argv.indexOf('--outDir') + 1] + '/assets'
       fs.mkdirSync(assets)
       fs.writeFileSync(assets + '/app.js', 'export default "example"')
       fs.writeFileSync(assets + '/app.js.map', '{}')`
    )
    await writeFile(
      join(root, styled),
      JSON.stringify({ fixture: 'test', raw: 100, gzip, ceiling })
    )
    const result = spawnSync('node', [worker, '--update-baseline'], {
      cwd: root,
      encoding: 'utf8',
    })
    return { result, saved: JSON.parse(await readFile(join(root, styled), 'utf8')) }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('P-34 refuses to re-record larger styled-view bytes', async () => {
  const { result, saved } = await updateStyledFixture(1, 200)
  expect(result.status, result.stderr).toBe(1)
  expect(result.stderr).toMatch(/cannot increase/i)
  expect(saved.gzip).toBe(1)
})

test('P-34 preserves an already tight ceiling when recording an improvement', async () => {
  const { result, saved } = await updateStyledFixture(90, 100)
  expect(result.status, result.stderr).toBe(0)
  expect(saved.gzip).toBeLessThan(90)
  expect(saved.ceiling).toBe(100)
})

test('P-34 rejects raised or removed budgets, even when the candidate fits its new limit', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'performance-budgets-budget-policy-'))
  try {
    const base = join(temp, 'base')
    const candidate = join(temp, 'candidate')
    for (const [path, value] of Object.entries(samples)) {
      await mkdir(dirname(join(base, path)), { recursive: true })
      await writeFile(join(base, path), JSON.stringify(value))
    }
    await cp(base, candidate, { recursive: true })
    const gate = 'web-budget-policy'
    await mkdir(join(candidate, 'repo/ci/probes'), { recursive: true })
    await symlink(
      join(import.meta.dir, gate + '.gate.ts'),
      join(candidate, 'repo/ci/probes', gate + '.gate.ts')
    )
    const env: NodeJS.ProcessEnv = { ...process.env, PERFORMANCE_BUDGETS_BASE_DIR: base }
    delete env.PERFORMANCE_BUDGETS_BASE_REF
    delete env.GITHUB_ACTIONS
    const run = () => runFixtureGate(candidate, [gate], env)
    await writeFile(
      join(candidate, styled),
      JSON.stringify({ gzip: 31819, ceiling: 31969 })
    )
    const clean = run()
    expect(clean.status, clean.output).toBe(0)
    const candidateRows = {
      [styled]: { gzip: 31820, ceiling: 31971 },
      [starter]: { thresholds: { jsGzip: 1 }, baseline: {} },
      [entries]: { entries: { 'fixture#Button': { gzip: 81, brotli: 60 } } },
      [bands]: { '@thestralui/button': 'heavy' },
      [app]: { libraryGzip: 501, coldGzip: 951 },
      [runtime]: {
        budgets: { mountP95: { baseline: 'PENDING-MEASUREMENT', allowance: 6 } },
      },
    }
    for (const [path, value] of Object.entries(candidateRows))
      await writeFile(join(candidate, path), JSON.stringify(value))
    const result = run()
    expect(result.status, result.output).toBe(1)
    proveGateRejection(gate, clean, result, /31971.*31970/)
    for (const failure of [
      /31971.*31970/,
      /thresholds\/jsGzip: 1 exceeds/,
      /baseline\/vite\/base\/jsGzip: removed/,
      /fixture#Button: 81.*80/,
      /fixture#Text: removed/,
      /15360.*2560/,
      /libraryGzip: 501.*500/,
      /coldGzip: 951.*950/,
      /mountP95\/baseline: pending/,
      /mountP95\/allowance: 6.*5/,
    ])
      expect(result.output).toMatch(failure)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})

const policy: WebBudgets = JSON.parse(readFileSync('repo/ci/web-budgets.json', 'utf8'))

test('new packed exports require exact first measurements and cannot replace old budgets', () => {
  const key = 'example#Control'
  const entry = { gzip: 1000, brotli: 800, probe: 'function' }
  const candidate = { ...policy, entries: { [key]: entry } }
  const base = { node: 'pinned', zlib: 'pinned', entries: {} }
  const reference = packedReferences(base, candidate)
  const measured = { ...structuredClone(reference), marginal: {}, violations: [] }
  const run = () => checkEntries(measured, reference, {}, base)
  expect(run().violations).toEqual([])
  expect(() => packedReferences(reference, candidate)).toThrow(/Duplicate packed entry/)
  for (const metric of ['gzip', 'brotli'] as const) {
    measured.entries[key][metric]++
    expect(run).toThrow(/first-packed-measurement/)
    measured.entries[key][metric]--
    const raised = structuredClone(candidate)
    raised.entries[key][metric]++
    expect(() => validateWebBudgets(raised, candidate)).toThrow(/Increased packed entry/)
  }
  expect(() => validateWebBudgets({ ...candidate, entries: {} }, candidate)).toThrow(
    /Removed packed entry/
  )
  const changed = structuredClone(candidate)
  changed.entries[key].probe = 'object'
  expect(() => validateWebBudgets(changed, candidate)).toThrow(/Changed packed export/)
  measured.entries[key].gzip = 1101
  expect(() => checkEntries(measured, reference, {}, reference)).toThrow(/ceiling 1100 B/)
})

test('every reviewed family has a hard one-byte boundary independent of packed export budgets', () => {
  const reference = { node: 'pinned', zlib: 'pinned', entries: {} }
  const familyBands = JSON.parse(readFileSync(bands, 'utf8'))
  const keys = Object.keys(policy.families)
  expect(keys).toHaveLength(23)
  const marginal = Object.fromEntries(
    keys.map((key) => [key, policy.families[key].ceiling])
  )
  const run = (base?: WebBudgets) =>
    checkEntries(
      { ...reference, violations: [], marginal },
      reference,
      Object.fromEntries(keys.map((key) => [key, familyBands[key]])),
      reference,
      { candidate: policy, base }
    )
  expect(run().violations).toEqual([])
  for (const key of keys) {
    marginal[key]++
    expect(() => run(policy)).toThrow(/family-size-ceiling/)
    expect(() => run()).toThrow(/must match measured/)
    marginal[key]--
  }
  delete marginal[keys[0]]
  expect(() => run(policy)).toThrow(/Missing reviewed family/)
})

test('reviewed starter budgets preserve both input inventories and reject one extra byte', () => {
  const { candidate, mode } = readStarterBudgets()
  const check = (actual: typeof candidate) =>
    checkDefaultApp(actual, candidate, candidate, mode)
  expect(check(candidate)).toEqual([])
  for (const key of ['libraryGzip', 'coldGzip'] as const)
    expect(() => check({ ...candidate, [key]: candidate[key] + 1 })).toThrow(
      /exceeding candidate/
    )
  expect(
    check({ ...candidate, inputs: {}, styledViewInputs: [] }).map((row) => row.rule)
  ).toEqual(['default-inputs', 'styled-view-inputs'])
})

test('reviewed budgets require evidence, cap headroom and cannot grow or disappear', () => {
  const key = Object.keys(policy.families)[0]
  const first = structuredClone(policy)
  first.starter.libraryGzip.measured--
  expect(() => validateWebBudgets(first)).toThrow(/recorded measurement/)
  first.starter.libraryGzip.measured++
  delete first.families[key]
  expect(() => validateWebBudgets(first)).toThrow(/23 reviewed/)
  const change = (mutate: (copy: WebBudgets) => void) => {
    const copy = structuredClone(policy)
    mutate(copy)
    return () => validateWebBudgets(copy, policy)
  }
  expect(change((p) => p.starter.libraryGzip.ceiling++)).toThrow(/exceeds base/)
  expect(change((p) => p.families[key].ceiling++)).toThrow(/exceeds base/)
  expect(change((p) => delete p.families[key])).toThrow(/Removed/)
  expect(change((p) => (p.families.new = p.families[key]))).toThrow(/No reviewed/)
  expect(change((p) => (p.families[key].reason = ''))).toThrow(/Invalid/)
  expect(change((p) => (p.starter.coldGzip.measured = 1))).toThrow(/Invalid/)
})
