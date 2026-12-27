import { beforeAll, expect, test } from 'bun:test'
import assert from 'node:assert/strict'
import { json } from '../admission'
import { budgetPath } from '../identity'
import type { Policy } from '../nightly'
import { runProtocol } from '../protocol'

const changes = 500
const counts = {
  admissionBlocked: 0,
  goodBlocked: 0,
  slowBlocked: 0,
  falseAlarms: 0,
  detected: 0,
}

beforeAll(async () => {
  const { reference } = json<Policy>(budgetPath)
  assert.ok(
    reference && reference.trials.length >= 20,
    'Need 20 clean calibration rounds'
  )
  const trials = reference.trials
  const counters = {
    commitsPerPress: Array(12).fill(3),
    layoutsPerPress: Array(12).fill(2),
  }
  let seed = 0x27dec026
  for (let change = 0; change < changes; change++) {
    // Draw contiguous circular blocks of four. Replay the same stream for
    // both changes, including every A/A batch and any second attempt.
    const starts: number[] = []
    function run(slow: boolean) {
      let cursor = 0
      return runProtocol('pr', {
        delay: async () => undefined,
        capture: async ({ phase, arm }) => {
          const block = Math.floor(cursor / 4)
          if (block === starts.length) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            starts.push(Math.floor((seed / 2 ** 32) * trials.length))
          }
          const row = trials[(starts[block] + (cursor++ % 4)) % trials.length]
          const trial = { ...row, press: { ...row.press } }
          if (slow && phase === 'comparison' && arm === 'candidate')
            trial.press.p95InputToCommitMs *= 1.05
          return { trial, counters, spikes: [], durationMs: 20_000 }
        },
      })
    }
    const good = await run(false)
    // An admission-only refusal consumes no candidate data and is identical.
    const slow = good.looks.length ? await run(true) : good
    if (!good.looks.length) counts.admissionBlocked++
    if (good.verdict === 'blocked-by-noise') counts.goodBlocked++
    if (slow.verdict === 'blocked-by-noise') counts.slowBlocked++
    if (good.verdict === 'FAIL') counts.falseAlarms++
    if (
      slow.verdict === 'FAIL' &&
      slow.looks
        .at(-1)
        ?.metrics.some(
          (m) =>
            m.journey === 'press' &&
            m.metric === 'p95InputToCommitMs' &&
            m.verdict === 'FAIL'
        )
    )
      counts.detected++
  }
  console.log(
    'Calibration power study',
    JSON.stringify({
      source: reference.rawSha256,
      rounds: trials.length,
      changes,
      ...counts,
      falseAlarmRate: counts.falseAlarms / changes,
      power: counts.detected / changes,
    })
  )
}, 600_000)

test('current Studio calibration produces fewer than 1% false FAILs', () => {
  expect(counts.falseAlarms / changes).toBeLessThan(0.01)
})

test('at least 95% of +5% changes fail on press latency, including blocked runs in the denominator', () => {
  expect(counts.detected / changes).toBeGreaterThanOrEqual(0.95)
})
