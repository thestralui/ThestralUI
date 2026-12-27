import assert from 'node:assert/strict'
import { timing } from './config'
import { journeys, metrics, type Limits } from './frames'

export type Verdict = 'PASS' | 'FAIL' | 'INCONCLUSIVE'

type Journey = (typeof journeys)[number]
type Metric = (typeof metrics)[number]

function values(rounds: readonly Limits[], journey: Journey, metric: Metric) {
  return rounds.map((round) => {
    const x = round[journey][metric]
    assert.ok(
      Number.isFinite(x) &&
        (metric === 'deadlineMissFraction' ? x >= 0 && x <= 1 : x > 0),
      'Invalid round ' + journey + ' ' + metric
    )
    return x
  })
}

function median(xs: number[]) {
  const sorted = xs.slice().sort((a, b) => a - b)
  const middle = Math.floor(xs.length / 2)
  return xs.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function medians(rounds: readonly Limits[]): Limits {
  assert.ok(rounds.length, 'Missing timing rounds')
  const result = { press: {}, scroll: {} } as Limits
  for (const j of journeys)
    for (const k of metrics) result[j][k] = median(values(rounds, j, k))
  return result
}

// Resample adjacent pairs together. In ABBA, the ith A and ith B are immediate
// neighbors, alternately AB and BA. They share short-term host drift. A row of
// the plan holds the multiplicity of every pair in one bootstrap resample.
// Reuse identical draws across metrics and on replay.
const plans = new Map<number, Uint8Array>()
function resamples(pairs: number) {
  const cached = plans.get(pairs)
  if (cached) return cached
  const exact = pairs === timing.aaRounds
  const draws = exact ? pairs ** pairs : timing.bootstrapDraws
  const plan = new Uint8Array(draws * pairs)
  let seed = 0x1eaf25
  for (let row = 0; row < draws; row++) {
    // Enumerate all 6^6 resamples for A/A. Use a fixed PRNG for larger looks.
    let code = row
    for (let i = 0; i < pairs; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const pair = exact ? code % pairs : Math.floor((seed / 2 ** 32) * pairs)
      plan[row * pairs + pair]++
      code = Math.floor(code / pairs)
    }
  }
  plans.set(pairs, plan)
  return plan
}

// Sort once, then find the two central observations for each weighted resample.
// This computes medians of all rounds, never medians of the per-pair ratios.
function pairedMedians(xs: number[], weights: Uint8Array) {
  const pairs = xs.length
  const order = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b])
  const samples = new Float64Array(weights.length / pairs)
  for (let row = 0; row < samples.length; row++) {
    let remaining = pairs / 2
    let left = 0
    for (const i of order) {
      const count = weights[row * pairs + i]
      if (!count) continue
      if (remaining > 0) left = xs[i]
      remaining -= count
      if (remaining < 0) {
        samples[row] = (left + xs[i]) / 2
        break
      }
    }
  }
  return samples
}

// Roundoff at an exact boundary (e.g. 0.07 - 0.06) must not create a FAIL.
const above = (value: number, threshold: number) => value - threshold > 1e-12

export function classify(lower: number, upper: number, tolerance: number): Verdict {
  if (above(lower, tolerance)) return 'FAIL'
  return above(upper, tolerance) ? 'INCONCLUSIVE' : 'PASS'
}

function intervals(base: readonly Limits[], candidate: readonly Limits[], alpha: number) {
  assert.equal(base.length, candidate.length, 'Unpaired timing rounds')
  const weights = resamples(base.length)
  return journeys.flatMap((journey) =>
    metrics.map((metric) => {
      const a = values(base, journey, metric)
      const b = values(candidate, journey, metric)
      const miss = metric === 'deadlineMissFraction'
      const effect = (x: number, y: number) => (miss ? 100 * (y - x) : y / x)
      const left = pairedMedians(a, weights)
      const right = pairedMedians(b, weights)
      for (let i = 0; i < left.length; i++) left[i] = effect(left[i], right[i])
      left.sort()
      const tail = Math.floor((left.length * alpha) / 2)
      const nominal = Math.floor((left.length * timing.alpha) / 2)
      const lower = left[tail]
      const upper = left[left.length - 1 - tail]
      const tolerance = miss ? timing.missTolerancePp : timing.ratioTolerance
      const baseMedian = median(a)
      const candidateMedian = median(b)
      return {
        journey,
        metric,
        base: baseMedian,
        candidate: candidateMedian,
        estimate: effect(baseMedian, candidateMedian),
        nominalLower: left[nominal],
        nominalUpper: left[left.length - 1 - nominal],
        lower,
        upper,
        tolerance,
        verdict: classify(lower, upper, tolerance),
      }
    })
  )
}

export function compare(base: readonly Limits[], candidate: readonly Limits[]) {
  assert.ok(
    timing.looks.some((n) => n === base.length),
    'Unscheduled sequential look'
  )
  // Report a descriptive 95% interval, but use wider decision intervals.
  // Bonferroni spends a 1% family error budget across every endpoint, look
  // and retry, irrespective of their dependence. This is nominal: the small
  // sample bootstrap still needs a measured false-alarm rate.
  const alpha =
    timing.familyAlpha /
    (journeys.length * metrics.length * timing.looks.length * timing.attempts)
  const results = intervals(base, candidate, alpha)
  const verdict: Verdict = results.some((x) => x.verdict === 'FAIL')
    ? 'FAIL'
    : results.every((x) => x.verdict === 'PASS')
      ? 'PASS'
      : 'INCONCLUSIVE'
  return { verdict, metrics: results }
}

export function admission(base: readonly Limits[], candidate: readonly Limits[]) {
  assert.equal(base.length, timing.aaRounds, 'Expected six rounds per A/A side')
  const results = intervals(base, candidate, timing.alpha)
  const admitted = results.every(({ metric, estimate, lower, upper }) => {
    const miss = metric === 'deadlineMissFraction'
    // Miss intervals are in percentage points. Center on zero even if there
    // were no misses in A, so equal zeroes are valid observations.
    const scale = miss ? 100 : 1
    return (
      !above(upper - lower, timing.maxWidth * scale) &&
      !above(Math.abs(estimate - (miss ? 0 : 1)), timing.maxBias * scale)
    )
  })
  return { admitted, metrics: results }
}

// The live comparison reports only descriptive intervals. The historical
// classifier above is retained for reproducing the Studio false-alarm study.
export function advisoryIntervals(base: readonly Limits[], candidate: readonly Limits[]) {
  assert.equal(base.length, timing.aaRounds, 'Expected six paired rounds')
  return intervals(base, candidate, timing.alpha).map(
    ({ journey, metric, estimate, lower, upper }) => ({
      journey,
      metric,
      estimate,
      lower,
      upper,
      unit: metric === 'deadlineMissFraction' ? 'percentage points' : 'head/base',
    })
  )
}
