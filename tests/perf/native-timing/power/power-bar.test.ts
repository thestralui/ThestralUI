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
