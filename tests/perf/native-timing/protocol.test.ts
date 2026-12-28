import { expect, test } from 'bun:test'
import assert from 'node:assert/strict'
import { roleFor } from './relative'
import {
  comparisonReport,
  provesCanary,
  runProtocol,
  type Round,
  type Slot,
} from './protocol'

function example(ms = 20): Round {
  const data = {
    p95FrameMs: ms,
    p95InputToCommitMs: ms,
    deadlineMissFraction: 0,
    frames: 300,
    inputs: 12,
  }
  return {
    trial: { press: data, scroll: { ...data } },
    counters: {
      commitsPerPress: Array(12).fill(3),
      layoutsPerPress: Array(12).fill(2),
      framesPerScroll: Array(12).fill(4),
    },
    durationMs: 20_000,
    spikes: [],
  }
}

function harness(round: (slot: Slot, number: number) => Round = () => example()) {
  const slots: Slot[] = [],
    waits: number[] = []
  return {
    slots,
    waits,
    capture: async (slot: Slot) => round(slot, slots.push(slot)),
    delay: async (ms: number) => {
      waits.push(ms)
    },
  }
}

for (const mode of ['aa', 'pr', 'canary'] as const) {
  test(mode + ' compares six ABBA pairs and passes identical work', async () => {
    const driver = harness()
    const result = await runProtocol(mode, driver)
    expect(result.verdict).toBe('PASS')
    expect(result.changes).toEqual([])
    expect(provesCanary(result)).toBeFalse()
    expect(driver.slots.map((slot) => slot.arm)).toEqual(
      Array(3).fill(['parent', 'candidate', 'candidate', 'parent']).flat()
    )
    for (const arm of ['parent', 'candidate']) {
      const side = driver.slots.filter((s) => s.arm === arm)
      expect(side.map((s) => s.index)).toEqual([1, 2, 3, 4, 5, 6])
      expect(side.map(roleFor)).toEqual(Array(6).fill(mode === 'aa' ? 'parent' : arm))
    }
    expect(driver.waits).toEqual([])
  })

  test(
    mode + ' reports intervals even under sustained host spikes and slow timing',
    async () => {
      const driver = harness((slot) => {
        const round = example(slot.arm === 'parent' ? 20 : 60)
        if (slot.arm === 'candidate') round.trial.scroll.deadlineMissFraction = 0.5
        round.spikes = ['load/cores', 'other CPU']
        return round
      })
      const result = await runProtocol(mode, driver)
      expect(result.verdict).toBe('PASS')
      expect(result.repeats).toBe(0)
      expect(driver.slots).toHaveLength(12)
      expect(driver.waits).toEqual([])
      expect(result.advisory).toHaveLength(6)
      const report = comparisonReport(result)
      expect(report[0]).toBe('Exact counters PASS')
      expect(report).toHaveLength(7)
      for (const line of report.slice(1))
        expect(line).toMatch(/^ADVISORY ONLY (press|scroll) .*95% interval \[.+, .+\]\)$/)
      for (const interval of result.advisory) {
        const effect =
          interval.metric === 'deadlineMissFraction'
            ? interval.journey === 'scroll'
              ? 50
              : 0
            : 3
        expect(interval.estimate).toBe(effect)
        expect(interval.lower).toBe(effect)
        expect(interval.upper).toBe(effect)
        expect(interval.unit).toBe(
          interval.metric === 'deadlineMissFraction' ? 'percentage points' : 'head/base'
        )
        expect(interval).not.toHaveProperty('verdict')
      }
    }
  )
}

for (const [counter, scenario] of [
  ['commitsPerPress', 'press'],
  ['layoutsPerPress', 'press'],
  ['framesPerScroll', 'scroll'],
  ['jsTasksPerPress', 'press'],
  ['jsTasksPerScroll', 'scroll'],
] as const) {
  test(
    counter + ' fails a single increase even when another interaction improves',
    async () => {
      function compare(increase: boolean) {
        return runProtocol(
          'pr',
          harness((slot) => {
            const round = example()
            round.counters[counter] = Array(12).fill(2)
            if (slot.arm === 'candidate' && slot.index === 6) {
              round.counters[counter]![0]--
              if (increase) round.counters[counter]![11]++
            }
            return round
          })
        )
      }
      const failure = await compare(true)
      expect(failure.verdict).toBe('FAIL')
      expect(failure.changes).toEqual([
        { scenario, counter, round: 6, interaction: 1, before: 2, after: 1 },
        { scenario, counter, round: 6, interaction: 12, before: 2, after: 3 },
      ])
      expect(provesCanary(failure)).toBeFalse()
      expect(comparisonReport(failure)).toContain(
        scenario + ' ' + counter + ' round 6 interaction 12 2 → 3'
      )
      const improvement = await compare(false)
      expect(improvement.verdict).toBe('PASS')
      expect(improvement.changes).toEqual(failure.changes.slice(0, 1))
    }
  )
}

test('rejects missing, invalid and asymmetric counts on either arm', async () => {
  for (const arm of ['parent', 'candidate']) {
    for (const mutate of [
      (r: Round) => r.counters.commitsPerPress.pop(),
      (r: Round) => r.counters.layoutsPerPress.fill(1.5),
      (r: Round) => r.counters.framesPerScroll.fill(0),
      (r: Round) => r.counters.framesPerScroll.fill(-1),
      (r: Round) => (r.counters.jsTasksPerPress = Array(12).fill(0)),
      (r: Round) => (r.counters.jsTasksPerScroll = Array(12).fill(1)),
    ]) {
      const driver = harness((slot) => {
        const round = example()
        if (slot.arm === arm) mutate(round)
        return round
      })
      await expect(runProtocol('pr', driver)).rejects.toThrow()
    }
  }
  const zeroTasks = harness(() => {
    const round = example()
    round.counters.jsTasksPerPress = Array(12).fill(0)
    round.counters.jsTasksPerScroll = Array(12).fill(0)
    return round
  })
  expect((await runProtocol('pr', zeroTasks)).verdict).toBe('PASS')
})

test('canary proof requires an extra React commit at every press, despite noise', async () => {
  const driver = harness((slot) => {
    const round = example()
    round.spikes = ['other CPU']
    if (slot.arm === 'candidate') {
      round.counters.commitsPerPress.fill(4)
      round.counters.layoutsPerPress.fill(3)
    }
    return round
  })
  const result = await runProtocol('canary', driver)
  assert.equal(result.verdict, 'FAIL')
  expect(result.changes.filter((c) => c.counter === 'commitsPerPress')).toHaveLength(72)
  expect(provesCanary(result)).toBeTrue()
  expect(provesCanary({ ...result, verdict: 'PASS' })).toBeFalse()
  const commits = result.changes.filter((c) => c.counter === 'commitsPerPress')
  const rest = commits.slice(1)
  expect(provesCanary({ ...result, changes: rest })).toBeFalse()
  expect(provesCanary({ ...result, changes: [rest[0], ...rest] })).toBeFalse()
  expect(
    provesCanary({ ...result, changes: [{ ...commits[0], after: 5 }, ...rest] })
  ).toBeFalse()
})

for (const mode of ['nightly', 'bisect'] as const) {
  test(
    mode + ' retries the exact spiked position and measures twenty clean rounds',
    async () => {
      const driver = harness((_, i) =>
        i === 14
          ? { ...example(999), spikes: ['load/cores'] }
          : example(i === 1 ? 100 : 20)
      )
      const result = await runProtocol(mode, driver)
      expect(driver.slots).toHaveLength(21)
      expect(driver.slots.every((s) => roleFor(s) === 'parent')).toBeTrue()
      expect(driver.slots[13]).toEqual(driver.slots[14])
      expect(result.repeats).toBe(1)
      expect(driver.waits).toEqual([5000])
      assert.equal(result.verdict, 'measured')
      expect(result.advisory).toEqual([])
      expect(result.trials.map((t) => t.press.p95FrameMs)).toEqual([
        100,
        ...Array(19).fill(20),
      ])
      expect(result.median.press.p95FrameMs).toBe(20)
    }
  )

  test(
    mode + ' stops after twenty minutes of spikes without declaring a breach',
    async () => {
      const busy = harness(() => ({ ...example(), spikes: ['other CPU'] }))
      expect((await runProtocol(mode, busy)).verdict).toBe('blocked-by-noise')
      expect(busy.waits).toEqual(Array(48).fill(5000))
    }
  )
}
