import { expect, test } from 'bun:test'
import { timing } from './config'
import { journeys, metrics } from './frames'
import { admission, classify, compare, medians } from './statistics'

function sample(ms = 20, miss = 0) {
  const data = { p95FrameMs: ms, deadlineMissFraction: miss, p95InputToCommitMs: 2 * ms }
  return { press: { ...data }, scroll: { ...data } }
}

const rounds = (n: number, ms = 20, miss = 0) =>
  Array.from({ length: n }, () => sample(ms, miss))

test('require complete looks and valid measured values', () => {
  expect(timing.looks).toEqual([12, 18, 24, 30, 36, 40])
  expect(() => compare(rounds(12), rounds(13))).toThrow(/Unpaired/)
  expect(() => compare(rounds(13), rounds(13))).toThrow(/Unscheduled/)
  expect(() => admission(rounds(5), rounds(5))).toThrow(/six rounds/)
  expect(() => compare(rounds(12, 0), rounds(12))).toThrow(/Invalid round/)
  expect(() => compare(rounds(12), rounds(12, 20, 1.1))).toThrow(/Invalid round/)
  expect(() => medians([])).toThrow(/Missing timing/)
  expect(() => medians(rounds(2, NaN))).toThrow(/Invalid round/)
})

test('strict lower-bound FAIL, inclusive upper-bound PASS, otherwise uncertain', () => {
  expect(classify(1.05, 1.06, 1.05)).toBe('INCONCLUSIVE')
  expect(classify(1.01, 1.05, 1.05)).toBe('PASS')
  expect(classify(1.05001, 1.1, 1.05)).toBe('FAIL')
  expect(compare(rounds(12, 20, 0.06), rounds(12, 21, 0.07)).verdict).toBe('PASS')
  expect(compare(rounds(12), rounds(12, 20, 0.010001)).verdict).toBe('FAIL')
  expect(compare(rounds(12), rounds(12, 10)).verdict).toBe('PASS')
})

test('any of the six sustained regressions fails independently, one outlier does not', () => {
  const base = rounds(12)
  for (const j of journeys) {
    for (const k of metrics) {
      const candidate = rounds(12)
      for (const r of candidate) r[j][k] = k === 'deadlineMissFraction' ? 0.011 : 60
      const check = compare(base, candidate)
      expect(check.verdict).toBe('FAIL')
      expect(check.metrics.filter((m) => m.verdict === 'FAIL')).toHaveLength(1)
    }
  }
  const noisy = rounds(12)
  noisy[2].press.p95FrameMs = 35.33064
  expect(compare(base, noisy).verdict).toBe('INCONCLUSIVE')
  expect(compare(rounds(18), [...noisy, ...rounds(6)]).verdict).toBe('PASS')
})

test('adjacent AB and BA rounds resample together and preserve the ratio of side medians', () => {
  const base = [10, 12, 20, 22, 30, 32].map((ms) => sample(ms))
  const scaled = base.map(({ press }) => sample(press.p95FrameMs * 1.02))
  const drift = admission(base, scaled)
  expect(drift.admitted).toBeTrue()
  expect(drift.metrics[0].lower).toBeCloseTo(1.02)
  expect(drift.metrics[0].upper).toBeCloseTo(1.02)
  const other = [15, 13, 28, 55, 33, 35].map((ms) => sample(ms))
  const result = admission(base, other)
  expect(result.metrics[0].estimate).toBeCloseTo(30.5 / 21)
  expect(result.admitted).toBeFalse()
  expect(medians(base.slice(1)).press.p95FrameMs).toBe(22)
})

test('A/A checks width and bias separately, including when no frames miss the deadline', () => {
  const base = rounds(6, 100)
  expect(admission(base, rounds(6, 103)).admitted).toBeTrue()
  expect(admission(base, rounds(6, 96.99)).admitted).toBeFalse()
  expect(admission(base, rounds(6, 100, 0.03)).admitted).toBeTrue()
  expect(admission(base, rounds(6, 100, 0.031)).admitted).toBeFalse()
  const other = [96, 96, 100, 100, 104, 104].map((ms) => sample(ms))
  const value = admission(base, other)
  expect(value.metrics[0].estimate).toBe(1)
  expect(value.metrics[0].lower).toBe(0.96)
  expect(value.metrics[0].upper).toBe(1.04)
  expect(value.admitted).toBeFalse()
})

test('replay is deterministic and an uncertain cap cannot pass', () => {
  const b = [...rounds(20), ...rounds(20, 24)]
  const result = compare(rounds(40), b)
  expect(result.verdict).toBe('INCONCLUSIVE')
  expect(compare(rounds(40), b)).toEqual(result)
})

test('decision intervals cover the nominal interval at every look', () => {
  expect(timing.alpha).toBe(0.05)
  expect(timing.familyAlpha).toBe(0.01)
  expect(timing.attempts).toBe(2)
  const cap = timing.looks[timing.looks.length - 1]
  const a = rounds(cap)
  const b = Array.from({ length: cap }, (_, i) => sample(18 + i / 5))
  for (const n of timing.looks) {
    const result = compare(a.slice(0, n), b.slice(0, n))
    for (const interval of result.metrics) {
      expect(interval.lower).toBeLessThanOrEqual(interval.nominalLower)
      expect(interval.upper).toBeGreaterThanOrEqual(interval.nominalUpper)
    }
    expect(result.metrics[0].upper).toBeGreaterThan(result.metrics[0].nominalUpper)
  }
})
