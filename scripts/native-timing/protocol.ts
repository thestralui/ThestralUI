import assert from 'node:assert/strict'
import { waitBudget } from './admission'
import { timing } from './config'
import type { Trial } from './frames'
import { admission, compare, medians } from './statistics'

export type Mode = 'pr' | 'aa' | 'canary' | 'nightly' | 'bisect'
type Arm = 'parent' | 'candidate'
export type Slot = {
  phase: 'admission' | 'comparison' | 'nightly'
  arm: Arm
  index: number
  attempt: number
  batch: number
}
export type Counters = { commitsPerPress: number[]; layoutsPerPress: number[] }
export type CounterApproval = {
  counter: keyof Counters
  before: number
  after: number
  base: string
  candidate: string
  owner: 'thestral-ui'
  reason: string
}
export type Round = {
  trial: Trial
  counters: Counters
  spikes: string[]
  durationMs: number
}
type Change = {
  counter: keyof Counters
  before: number
  after: number
  round: number
  press: number
  reason?: string
}
type Driver = {
  capture: (slot: Slot) => Promise<Round>
  delay: (ms: number) => Promise<void>
  report?: (event: unknown) => void
}

export function counterChanges(a: Round[], b: Round[], approvals: CounterApproval[]) {
  const changes: Change[] = []
  assert.equal(a.length, b.length)
  for (const counter of ['commitsPerPress', 'layoutsPerPress'] as const) {
    for (let i = 0; i < a.length; i++) {
      const first = a[i].counters[counter],
        second = b[i].counters[counter]
      for (const values of [first, second]) {
        assert.equal(values.length, 12, 'Expected counts for every press')
        assert.ok(
          values.every((x) => Number.isSafeInteger(x) && x >= 0),
          'Invalid counter'
        )
      }
      first.forEach((before, p) => {
        const after = second[p]
        if (before === after) return
        const approval = approvals.find(
          (row) => row.counter === counter && row.before === before && row.after === after
        )
        changes.push({
          counter,
          before,
          after,
          round: i + 1,
          press: p + 1,
          ...(approval && { reason: approval.reason }),
        })
      })
    }
  }
  return changes
}

const trials = (rounds: Round[]) => rounds.map((r) => r.trial)
const abba = ['parent', 'candidate', 'candidate', 'parent'] as const

// Collection and evidence replay drive the same state machine. A spike consumes
// a trace and the wait budget, never an ABBA position or a statistical look.
export async function runProtocol(
  mode: Mode,
  driver: Driver,
  approvals: CounterApproval[] = []
) {
  const admissions: (ReturnType<typeof admission> & { stableCounters: boolean })[] = []
  const looks: (ReturnType<typeof compare> & {
    rounds: number
    attempt: number
    changes: Change[]
  })[] = []
  const budget = waitBudget()
  let repeats = 0
  const result = (verdict: 'PASS' | 'FAIL' | 'blocked-by-noise' | 'measured') => ({
    verdict,
    admissions,
    looks,
    repeats,
  })
  const take = async (slot: Slot) => {
    for (;;) {
      const round = await driver.capture(slot)
      if (!round.spikes.length) return round
      repeats++
      driver.report?.({ repeat: slot, spikes: round.spikes })
      const cost = round.durationMs + 5000
      if (cost > budget.remainingMs) return
      budget.remainingMs -= cost
      await driver.delay(5000)
    }
  }
  if (mode === 'nightly') {
    const rounds: Round[] = []
    for (let i = 1; i <= timing.nightlyRounds; i++) {
      const round = await take({
        phase: 'nightly',
        arm: 'parent',
        index: i,
        attempt: 1,
        batch: 1,
      })
      if (!round) return result('blocked-by-noise')
      rounds.push(round)
    }
    return {
      ...result('measured'),
      median: medians(trials(rounds)),
      trials: trials(rounds),
    }
  }
  for (let attempt = 1; attempt <= timing.attempts; attempt++) {
    let batch = 0
    const fill = async (phase: Slot['phase'], target: number, a: Round[], b: Round[]) => {
      while (a.length + b.length < 2 * target) {
        const arm = abba[(a.length + b.length) % 4]
        const side = arm === 'parent' ? a : b
        const round = await take({ phase, arm, attempt, batch, index: side.length + 1 })
        if (!round) return false
        side.push(round)
      }
      return true
    }
    for (;;) {
      batch++
      const a: Round[] = [],
        b: Round[] = []
      if (!(await fill('admission', timing.aaRounds, a, b)))
        return result('blocked-by-noise')
      const aa = {
        ...admission(trials(a), trials(b)),
        stableCounters: !counterChanges(a, b, []).length,
      }
      admissions.push(aa)
      driver.report?.({ admission: aa })
      if (aa.admitted && aa.stableCounters) break
      driver.report?.('noisy host')
      if (mode === 'aa' || budget.remainingMs < timing.admissionDelayMs)
        return result('blocked-by-noise')
      budget.remainingMs -= timing.admissionDelayMs
      await driver.delay(timing.admissionDelayMs)
    }
    if (mode === 'aa') return result('PASS')
    const a: Round[] = [],
      b: Round[] = []
    for (const rounds of timing.looks) {
      if (!(await fill('comparison', rounds, a, b))) return result('blocked-by-noise')
      const changes = counterChanges(a, b, approvals)
      const look = { attempt, rounds, changes, ...compare(trials(a), trials(b)) }
      looks.push(look)
      driver.report?.({ look })
      if (changes.some((c) => c.after > c.before && !c.reason)) return result('FAIL')
      if (look.verdict !== 'INCONCLUSIVE') return result(look.verdict)
    }
    driver.report?.('noisy host')
    if (attempt < timing.attempts) await driver.delay(timing.retryDelayMs)
  }
  return result('blocked-by-noise')
}
