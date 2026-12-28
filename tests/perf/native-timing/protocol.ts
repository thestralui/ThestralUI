import assert from 'node:assert/strict'
import { waitBudget } from './admission'
import { timing } from './config'
import type { Trial } from './frames'
import { advisoryIntervals, medians } from './statistics'

export type Mode = 'pr' | 'aa' | 'canary' | 'nightly' | 'bisect'
type Arm = 'parent' | 'candidate'
export type Slot = {
  phase: 'admission' | 'comparison' | 'nightly'
  arm: Arm
  index: number
  attempt: number
  batch: number
}
export type Counters = {
  commitsPerPress: number[]
  layoutsPerPress: number[]
  framesPerScroll: number[]
  jsTasksPerPress?: number[]
  jsTasksPerScroll?: number[]
}
export type Round = {
  trial: Trial
  counters: Counters
  spikes: string[]
  durationMs: number
}
type Change = {
  scenario: 'press' | 'scroll'
  counter: keyof Counters
  before: number
  after: number
  round: number
  interaction: number
}
type Driver = {
  capture: (slot: Slot) => Promise<Round>
  delay: (ms: number) => Promise<void>
  report?: (event: unknown) => void
}

const scenarios = {
  commitsPerPress: 'press',
  layoutsPerPress: 'press',
  framesPerScroll: 'scroll',
  jsTasksPerPress: 'press',
  jsTasksPerScroll: 'scroll',
} as const

export function counterChanges(a: Round[], b: Round[]) {
  const changes: Change[] = []
  assert.equal(a.length, b.length, 'Unpaired counter rounds')
  for (const counter of Object.keys(scenarios) as (keyof Counters)[]) {
    const scenario = scenarios[counter]
    const optional = counter === 'jsTasksPerPress' || counter === 'jsTasksPerScroll'
    if (optional && [...a, ...b].every((r) => r.counters[counter] === undefined)) continue
    const validate = (values: number[] | undefined) => {
      assert.ok(
        Array.isArray(values) &&
          values.length === 12 &&
          Array.from(values).every(
            (x) => Number.isSafeInteger(x) && x >= (optional ? 0 : 1)
          ),
        'Expected 12 valid counts for ' + scenario + ' ' + counter
      )
      return values
    }
    for (let i = 0; i < a.length; i++) {
      const first = validate(a[i].counters[counter])
      const second = validate(b[i].counters[counter])
      first.forEach((before, p) => {
        const after = second[p]
        if (before !== after)
          changes.push({
            scenario,
            counter,
            before,
            after,
            round: i + 1,
            interaction: p + 1,
          })
      })
    }
  }
  return changes
}

const trials = (rounds: Round[]) => rounds.map((r) => r.trial)
const abba = ['parent', 'candidate', 'candidate', 'parent'] as const

// Raw replay and live collection use exactly the same rounds. The two A/A
// arms run the same installed base. A CPU spike cannot discard a regression.
export async function runProtocol(mode: Mode, driver: Driver) {
  const a: Round[] = [],
    b: Round[] = []
  if (mode !== 'nightly' && mode !== 'bisect') {
    const phase = mode === 'aa' ? 'admission' : 'comparison'
    for (let i = 0; i < 2 * timing.aaRounds; i++) {
      const arm = abba[i % abba.length]
      const side = arm === 'parent' ? a : b
      side.push(
        await driver.capture({ phase, arm, attempt: 1, batch: 1, index: side.length + 1 })
      )
    }
    const changes = counterChanges(a, b)
    const verdict = changes.some((c) => c.after > c.before)
      ? ('FAIL' as const)
      : ('PASS' as const)
    const advisory = advisoryIntervals(trials(a), trials(b))
    return { verdict, changes, advisory, repeats: 0 }
  }

  // Only absolute timing measurements and breach attribution require a quiet
  // round. Keep the raw trace of every rejected slot and replay the wait budget.
  let repeats = 0
  const budget = waitBudget()
  const changes: Change[] = []
  const advisory: ReturnType<typeof advisoryIntervals> = []
  while (a.length < timing.nightlyRounds) {
    const slot: Slot = {
      phase: 'nightly',
      arm: 'parent',
      index: a.length + 1,
      attempt: 1,
      batch: 1,
    }
    const round = await driver.capture(slot)
    if (!round.spikes.length) {
      a.push(round)
      continue
    }
    repeats++
    driver.report?.({ repeat: slot, spikes: round.spikes })
    const cost = round.durationMs + 5000
    if (cost > budget.remainingMs)
      return { verdict: 'blocked-by-noise' as const, repeats, changes, advisory }
    budget.remainingMs -= cost
    await driver.delay(5000)
  }
  return {
    verdict: 'measured' as const,
    repeats,
    changes,
    advisory,
    median: medians(trials(a)),
    trials: trials(a),
  }
}

export function provesCanary(result: Awaited<ReturnType<typeof runProtocol>>) {
  const commits = result.changes.filter((c) => c.counter === 'commitsPerPress')
  return (
    result.verdict === 'FAIL' &&
    commits.length === timing.aaRounds * 12 &&
    commits.every(
      (c, i) =>
        c.scenario === 'press' &&
        c.round === Math.floor(i / 12) + 1 &&
        c.interaction === (i % 12) + 1 &&
        c.after === c.before + 1
    )
  )
}

export function comparisonReport(result: Awaited<ReturnType<typeof runProtocol>>) {
  return [
    'Exact counters ' + result.verdict,
    ...result.changes.map(
      (c) =>
        `${c.scenario} ${c.counter} round ${c.round} interaction ${c.interaction} ${c.before} → ${c.after}`
    ),
    ...result.advisory.map(
      (m) =>
        `ADVISORY ONLY ${m.journey} ${m.metric} ${m.estimate.toFixed(4)} ${m.unit} (95% interval [${m.lower.toFixed(4)}, ${m.upper.toFixed(4)}])`
    ),
  ]
}
