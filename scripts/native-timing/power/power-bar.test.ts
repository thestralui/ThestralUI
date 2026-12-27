import { beforeAll, expect, test } from 'bun:test'
import { simulate } from '../simulation'

let result: ReturnType<typeof simulate>
beforeAll(() => {
  result = simulate()
  console.log('Studio timing simulation', JSON.stringify(result))
}, 600_000)

test('Studio noise yields <1% false alarms across all six metrics', () => {
  expect(result.falseAlarmRate).toBeLessThan(0.01)
})

test('a true +5% press latency regression fails the timing test at least 95% of the time', () => {
  // A lower endpoint above parity alone is insufficient. A true effect of
  // 1.05 lies exactly on the boundary that the lower endpoint must exceed.
  expect(result.powerAtFivePercent).toBeGreaterThanOrEqual(0.95)
})

test('refused hosts earn no credit toward end-to-end detection at +5%', () => {
  expect(result.admittedDetectionsPerChange).toBeGreaterThanOrEqual(0.95)
})
