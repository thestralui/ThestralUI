import { expect, test } from 'bun:test'
import studio from './fixtures/studio-rounds.json'
import { simulate } from './simulation'
import { compare } from './statistics'

test('scaling the press p95 endpoints agrees with bootstrapping the slow rounds', () => {
  expect(studio).toHaveLength(6)
  expect(studio[4].press.p95FrameMs).toBe(35.33064)
  const a = [...studio, ...studio]
  const b = [...studio.slice(1), ...studio, studio[0]]
  const slow = b.map((round) => ({
    ...round,
    press: { ...round.press, p95InputToCommitMs: round.press.p95InputToCommitMs * 1.05 },
  }))
  const measured = compare(a, b)
  const injected = compare(a, slow)
  for (const [index, metric] of measured.metrics.entries()) {
    const scale =
      metric.journey === 'press' && metric.metric === 'p95InputToCommitMs' ? 1.05 : 1
    for (const key of ['estimate', 'lower', 'upper'] as const) {
      expect(injected.metrics[index][key]).toBeCloseTo(metric[key] * scale, 10)
    }
  }
})

test('the simulation gives blocked or uncertain comparisons no detection credit', () => {
  const run = simulate(4)
  expect(run.inconclusive).toBeGreaterThan(0)
  expect(run.falseAlarms + run.inconclusive).toBeLessThanOrEqual(run.changes)
  expect(run.detected + run.slowInconclusive).toBeLessThanOrEqual(run.changes)
  expect(run.powerAtFivePercent).toBe(run.detected / run.changes)
  expect(run.falseAlarmRate).toBe(run.falseAlarms / run.changes)
  if (!run.admissions) expect(run.admittedPowerAtFivePercent).toBeNull()
})
