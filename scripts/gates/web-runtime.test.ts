import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import reference from '../../code/comparisons/web-runtime-baseline.json'
import { proveGateRejection, runCanaryProbe, runFixtureGate } from './self-test'
import { p95 } from './web-runtime-browser'
import {
  assertRuntimeBudgets,
  parseRuntimePolicy,
  runtimeFailures,
  runtimeReference,
} from './web-runtime.gate'

const keys = Object.keys(reference.budgets) as (keyof typeof reference.budgets)[]
const system = {
  processor: 'test',
  platform: process.platform,
  arch: process.arch,
  os: 'test',
  browser: 'test',
  throttle: 4,
  dataset: 5000,
  mountCycles: 24,
  scrollSamples: 40,
}
const trial = (value: number) => ({
  system,
  metrics: Object.fromEntries(keys.map((key) => [key, value])) as Record<
    keyof typeof reference.budgets,
    number
  >,
})
const initial = parseRuntimePolicy({
  system: 'PENDING-MEASUREMENT',
  budgets: Object.fromEntries(
    keys.map((key) => [key, { baseline: 'PENDING-MEASUREMENT', allowance: 0 }])
  ),
})

test('T-65 keeps every regression and rejects missing, unknown and invalid measurements even before calibration', () => {
  const base = runtimeReference([trial(10), trial(10), trial(10)], initial)
  const candidate = runtimeReference([trial(12), trial(12), trial(12)], initial)
  expect(runtimeFailures(trial(10), base)).toEqual([])
  expect(runtimeFailures(trial(11), candidate)).toEqual([])
  expect(runtimeFailures(trial(11), base)).toHaveLength(keys.length)
  const broken = trial(10)
  Reflect.deleteProperty(broken.metrics, 'openStressPageP95Ms')
  Object.assign(broken.metrics, { unknown: 1, peakRows: NaN })
  expect(runtimeFailures(broken, initial).join('\n')).toMatch(
    /unknown[\s\S]*openStressPageP95Ms[\s\S]*peakRows/
  )
})

test('P-36 the candidate measurement must pass the reviewed base and the proposed candidate limits', async () => {
  const tight = runtimeReference([trial(10), trial(10), trial(10)], initial)
  const loose = runtimeReference([trial(12), trial(12), trial(12)], initial)
  const observation = trial(10)
  observation.metrics.typingP95Ms++
  expect(() => assertRuntimeBudgets(observation, loose, tight)).toThrow(
    /^base runtime budget: typingP95Ms/
  )
  expect(() => assertRuntimeBudgets(observation, tight, loose)).toThrow(
    /^candidate runtime budget: typingP95Ms/
  )
  expect(() => assertRuntimeBudgets(observation, tight, tight)).toThrow(
    /base runtime budget: typingP95Ms[^\n]*\ncandidate runtime budget: typingP95Ms/
  )
  expect(() => assertRuntimeBudgets(trial(10), tight, tight)).not.toThrow()
  proveGateRejection(
    'web-runtime',
    await runCanaryProbe(() => assertRuntimeBudgets(trial(10), tight, tight)),
    await runCanaryProbe(() => assertRuntimeBudgets(observation, loose, tight)),
    /base runtime budget: typingP95Ms/
  )
})

test('P-35 uses nearest-rank p95, records the per-metric median of exactly three trials and rejects runner drift', () => {
  expect(p95(Array.from({ length: 20 }, (_, i) => i + 1))).toBe(19)
  expect(() => p95([])).toThrow(/samples/)
  const trials = [trial(100), trial(20), trial(10)]
  trials[2]!.metrics.heapGrowthKiB = 90
  const measured = runtimeReference(trials, initial)
  expect(measured.budgets.openStressPageP95Ms.baseline).toBe(20)
  expect(measured.budgets.heapGrowthKiB.baseline).toBe(90)
  expect(() => runtimeReference(trials.slice(0, 2), initial)).toThrow(/three/)
  trials[2] = { ...trials[2]!, system: { ...system, processor: 'different' } }
  expect(() => runtimeReference(trials, initial)).toThrow(/processor/)
})

async function runBudgetFixture(candidate: object, base?: object) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-runtime-policy-'))
  const path = 'code/comparisons/web-runtime-baseline.json'
  try {
    await mkdir(join(root, 'scripts/gates'), { recursive: true })
    await symlink(
      join(import.meta.dir, 'web-runtime.gate.ts'),
      join(root, 'scripts/gates/web-runtime.gate.ts')
    )
    await mkdir(join(root, 'code/comparisons'), { recursive: true })
    await writeFile(join(root, path), JSON.stringify(candidate))
    const previous = join(root, 'previous')
    await mkdir(join(previous, 'code/comparisons'), { recursive: true })
    if (base) await writeFile(join(previous, path), JSON.stringify(base))
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PERFORMANCE_BUDGETS_BASE_DIR: previous,
    }
    delete env.PERFORMANCE_BUDGETS_BASE_REF
    delete env.GITHUB_ACTIONS
    return runFixtureGate(root, ['web-runtime'], env)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('gate runner rejects a missing runtime metric before browser launch', async () => {
  const broken = structuredClone(reference)
  Reflect.deleteProperty(broken.budgets, 'typingP95Ms')
  const result = await runBudgetFixture(broken)
  expect(result.status, result.output).toBe(1)
  expect(result.output).toContain('Missing or invalid runtime budget: typingP95Ms')
})

test('gate runner rejects a P-36 measured-to-pending downgrade before browser launch', async () => {
  const measured = runtimeReference([trial(10), trial(10), trial(10)], initial)
  const downgraded = structuredClone(measured)
  downgraded.budgets.typingP95Ms.baseline = 'PENDING-MEASUREMENT'
  const result = await runBudgetFixture(downgraded, measured)
  expect(result.status, result.output).toBe(1)
  expect(result.output).toContain('Removed measured runtime reference: typingP95Ms')
})
