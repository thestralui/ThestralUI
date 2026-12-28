import { readFileSync } from 'node:fs'
import { median } from '../../code/comparisons/benchmark-statistics'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'
import { readBaseBudget } from './web-budget-base'
import { measureTrials, withRuntimeBuild } from './web-runtime-browser'

const path = 'code/comparisons/web-runtime-baseline.json'
const pending = 'PENDING-MEASUREMENT'
const keys = [
  'openStressPageP95Ms',
  'typingP95Ms',
  'typingMaxCommits',
  'themeSwitchP95Ms',
  'pressToStyleP95Ms',
  'scrollTwoFramesP95Ms',
  'peakRows',
  'heapGrowthKiB',
  'motionFrameP95Ms',
] as const
type Metric = (typeof keys)[number]
type Trial = Awaited<ReturnType<typeof measureTrials>>[number]
type Policy = {
  system: typeof pending | Trial['system']
  budgets: Record<Metric, { baseline: number | typeof pending; allowance: number }>
}

const nonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function parseRuntimePolicy(value: unknown): Policy {
  if (!object(value) || !object(value.budgets)) throw Error('Missing runtime budgets')
  const budgets = value.budgets
  const errors: string[] = []
  for (const key of keys) {
    const row = budgets[key]
    if (
      !object(row) ||
      !nonnegative(row.allowance) ||
      (row.baseline !== pending && !nonnegative(row.baseline))
    ) {
      errors.push('Missing or invalid runtime budget: ' + key)
    }
  }
  for (const key of Object.keys(budgets)) {
    if (!keys.some((name) => name === key)) errors.push('Unbudgeted runtime key: ' + key)
  }
  const system = value.system
  if (system === pending) {
    if (Object.values(budgets).some((row) => object(row) && row.baseline !== pending))
      errors.push('Measured references need a system fingerprint')
  } else if (
    !object(system) ||
    !['processor', 'platform', 'os', 'arch', 'browser'].every(
      (key) => typeof system[key] === 'string' && system[key].trim()
    ) ||
    system.throttle !== 4 ||
    system.dataset !== 5000 ||
    system.mountCycles !== 24 ||
    system.scrollSamples !== 40
  ) {
    errors.push('Invalid runtime system fingerprint')
  }
  if (errors.length) throw Error(errors.join('\n'))
  return value as Policy
}

export function runtimeFailures(trial: Trial, policy: Policy): string[] {
  const errors: string[] = []
  if (policy.system !== pending) {
    for (const key of Object.keys(policy.system) as (keyof Trial['system'])[]) {
      if (trial.system[key] !== policy.system[key])
        errors.push('System fingerprint differs: ' + key)
    }
  }
  for (const key of Object.keys(trial.metrics)) {
    if (!keys.some((name) => name === key))
      errors.push('Unbudgeted runtime metric: ' + key)
  }
  for (const key of keys) {
    const actual = trial.metrics[key]
    const { baseline, allowance } = policy.budgets[key]
    if (!nonnegative(actual))
      errors.push('Missing or invalid runtime measurement: ' + key)
    else if (baseline !== pending && actual > baseline + allowance)
      errors.push(`${key}: ${actual} exceeds ${baseline} + ${allowance}`)
  }
  return errors
}

export function runtimeReference(trials: Trial[], policy: Policy): Policy {
  if (trials.length !== 3)
    throw Error('A runtime reference requires three independent trials')
  const system = trials[0]!.system
  // Calibrate the existing allowances on one machine. Compare against the old limits in the gate.
  const first = parseRuntimePolicy({
    system,
    budgets: Object.fromEntries(
      keys.map((key) => [
        key,
        { baseline: pending, allowance: policy.budgets[key].allowance },
      ])
    ),
  })
  const errors = trials.flatMap((trial) => runtimeFailures(trial, first))
  if (errors.length) throw Error(errors.join('\n'))
  for (const key of keys)
    first.budgets[key].baseline = median(trials.map((trial) => trial.metrics[key]))
  return first
}

export function assertRuntimeBudgets(trial: Trial, candidate: Policy, base?: Policy) {
  const policies = base ? { base, candidate } : { candidate }
  const failures = Object.entries(policies).flatMap(([source, policy]) =>
    runtimeFailures(trial, policy).map(
      (failure) => source + ' runtime budget: ' + failure
    )
  )
  if (failures.length) throw Error(failures.join('\n'))
}

async function checkRuntime(forceMeasurement: boolean) {
  const candidate = parseRuntimePolicy(JSON.parse(readFileSync(path, 'utf8')))
  const baseFile = readBaseBudget(path)
  const base = baseFile === undefined ? undefined : parseRuntimePolicy(baseFile)
  const notes: string[] = []
  const violations: Violation[] = []
  for (const key of keys) {
    if (candidate.budgets[key].baseline !== pending) continue
    if (base && base.budgets[key].baseline !== pending)
      throw Error('Removed measured runtime reference: ' + key)
    violations.push({ path, rule: 'pending-runtime-reference', snippet: key })
  }
  if (violations.length)
    notes.push(
      `${violations.length} references PENDING-MEASUREMENT until quiet-host calibration`
    )
  const needsTrial =
    forceMeasurement ||
    process.env.CI === 'true' ||
    keys.some((key) => candidate.budgets[key].baseline !== pending)
  await withRuntimeBuild(async (dir) => {
    notes.push('Built the production test-app runtime fixture')
    if (!needsTrial) return
    const [trial] = await measureTrials(dir, 1)
    assertRuntimeBudgets(trial!, candidate, base)
    notes.push('Chromium runtime trial ' + JSON.stringify(trial))
  })
  return { notes, violations }
}

export default {
  name: 'web-runtime',
  description:
    'Check production Chromium runtime measurements against the base and candidate references.',
  run: () => checkRuntime(false),
} satisfies Gate

if (import.meta.main) {
  const mode = process.argv[2]
  if (mode === '--reference') {
    const policy = parseRuntimePolicy(JSON.parse(readFileSync(path, 'utf8')))
    const reference = await withRuntimeBuild(async (dir) =>
      runtimeReference(await measureTrials(dir, 3), policy)
    )
    console.log(JSON.stringify(reference, null, 2))
  } else if (mode === '--diagnostic') {
    const report = await checkRuntime(true)
    console.log(report.notes.join('\n'))
  } else throw Error('Use --diagnostic or --reference, or run bun run gates web-runtime')
}
