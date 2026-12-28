import { beforeAll, expect, test } from 'bun:test'
import assert from 'node:assert/strict'
import { json } from '../admission'
import { budgetPath } from '../identity'
import type { Policy } from '../nightly'
import { provesCanary, runProtocol } from '../protocol'

const changes = 500
const counts = { aaPasses: 0, prPasses: 0, falseAlarms: 0, detected: 0 }

beforeAll(async () => {
  const { reference } = json<Policy>(budgetPath)
  assert.ok(
    reference && reference.trials.length >= 20,
    'Need 20 clean calibration rounds'
  )
  const trials = reference.trials
  let seed = 0x27dec026
  for (let change = 0; change < changes; change++) {
    // Replay the same contiguous circular blocks of four for all three runs.
    // Timings come from the Studio. The counts are controlled inputs.
    const starts: number[] = []
    function run(mode: 'aa' | 'pr' | 'canary') {
      let cursor = 0
      return runProtocol(mode, {
        delay: async () => undefined,
        capture: async ({ arm }) => {
          const block = Math.floor(cursor / 4)
          if (block === starts.length) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            starts.push(Math.floor((seed / 2 ** 32) * trials.length))
          }
          const trial = trials[(starts[block] + (cursor++ % 4)) % trials.length]
          const counters = {
            commitsPerPress: Array(12).fill(
              mode === 'canary' && arm === 'candidate' ? 4 : 3
            ),
            layoutsPerPress: Array(12).fill(2),
            framesPerScroll: Array(12).fill(4),
          }
          return { trial, counters, spikes: [], durationMs: 20_000 }
        },
      })
    }
    const aa = await run('aa')
    const good = await run('pr')
    const injected = await run('canary')
    if (aa.verdict === 'PASS') counts.aaPasses++
    if (good.verdict === 'PASS') counts.prPasses++
    if (good.verdict === 'FAIL') counts.falseAlarms++
    if (provesCanary(injected)) counts.detected++
  }
  console.log(
    'Studio calibration counter replay',
    JSON.stringify({
      source: reference.rawSha256,
      rounds: trials.length,
      changes,
      ...counts,
      falseAlarmRate: counts.falseAlarms / changes,
    })
  )
}, 600_000)

test('current Studio calibration produces fewer than 1% false FAILs', () => {
  expect(counts.falseAlarms / changes).toBeLessThan(0.01)
})

test('every base-vs-base replay passes and every extra-render canary fails', () => {
  expect(counts.aaPasses).toBe(changes)
  expect(counts.prPasses).toBe(changes)
  expect(counts.detected).toBe(changes)
})
