import { expect, test } from 'bun:test'
import { roleFor } from './relative'
import { runProtocol, type Round, type Slot } from './protocol'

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
    counters: { commitsPerPress: Array(12).fill(3), layoutsPerPress: Array(12).fill(2) },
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

test('base-only admission and ABBA rounds use one APK per arm and exactly 12 rounds per side', async () => {
  const driver = harness()
  const result = await runProtocol('pr', driver)
  expect(result.verdict).toBe('PASS')
  expect(driver.slots).toHaveLength(36)
  expect(driver.slots.slice(0, 12).every((slot) => roleFor(slot) === 'parent')).toBeTrue()
  const comparison = driver.slots.slice(12)
  expect(comparison.map(roleFor)).toEqual(
    Array(6).fill(['parent', 'candidate', 'candidate', 'parent']).flat()
  )
  expect(comparison.filter((s) => s.arm === 'parent').map((s) => s.index)).toEqual(
    Array.from({ length: 12 }, (_, i) => i + 1)
  )
})

test('a spike repeats exactly that position and cannot sink the comparison', async () => {
  const driver = harness((_, n) =>
    n === 14 ? { ...example(999), spikes: ['load/cores'] } : example()
  )
  const result = await runProtocol('pr', driver)
  expect(result.verdict).toBe('PASS')
  expect(result.repeats).toBe(1)
  expect(driver.slots[13]).toEqual(driver.slots[14])
  expect(driver.waits).toEqual([5000])
  const busy = harness(() => ({ ...example(), spikes: ['other CPU'] }))
  expect((await runProtocol('pr', busy)).verdict).toBe('blocked-by-noise')
  expect(busy.waits).toHaveLength(48)
})

test('repeat noisy admission only within the 20 minute wait budget, never call it a regression', async () => {
  const noisy = harness((s) => example(s.arm === 'candidate' ? 21 : 20))
  const result = await runProtocol('pr', noisy)
  expect(result.admissions).toHaveLength(5)
  expect(result.verdict).toBe('blocked-by-noise')
  expect(result.looks).toHaveLength(0)
  expect(noisy.waits).toEqual(Array(4).fill(300000))
  expect(noisy.slots.every((slot) => roleFor(slot) === 'parent')).toBeTrue()
  const recovers = harness((s) =>
    example(s.batch === 1 && s.arm === 'candidate' ? 21 : 20)
  )
  expect((await runProtocol('pr', recovers)).verdict).toBe('PASS')
  expect(recovers.waits).toEqual([300000])
})

test('sequentially inconclusive results get a single fresh retry and stay blocked at the cap', async () => {
  const driver = harness((s) =>
    example(roleFor(s) === 'candidate' && s.index % 2 === 1 ? 24 : 20)
  )
  const result = await runProtocol('pr', driver)
  expect(result.verdict).toBe('blocked-by-noise')
  expect(result.looks.map((l) => l.rounds)).toEqual([
    12, 18, 24, 30, 36, 40, 12, 18, 24, 30, 36, 40,
  ])
  expect(result.looks.every((l) => l.verdict === 'INCONCLUSIVE')).toBeTrue()
  expect(result.admissions).toHaveLength(2)
  expect(driver.waits).toEqual([600000])
  expect(driver.slots.length).toBe(184)
})

test('a sustained canary fails timing without a special verdict, a steady change passes', async () => {
  const driver = harness((s) => example(roleFor(s) === 'candidate' ? 21.5 : 20))
  const canary = await runProtocol('canary', driver)
  expect(canary.verdict).toBe('FAIL')
  expect(canary.looks[0].verdict).toBe('FAIL')
  expect((await runProtocol('canary', harness())).verdict).toBe('PASS')
})

test('exact per-press changes cannot cancel, exceptions require the recorded increase', async () => {
  const driver = harness((slot) => {
    const round = example()
    if (roleFor(slot) === 'candidate' && slot.index === 2) {
      round.counters.commitsPerPress[1]++
      round.counters.commitsPerPress[2]--
      round.counters.layoutsPerPress[5]--
    }
    return round
  })
  const first = await runProtocol('pr', driver)
  expect(first.verdict).toBe('FAIL')
  expect(first.looks[0].verdict).toBe('PASS')
  expect(first.looks[0].changes.map((c) => [c.counter, c.press, c.after])).toEqual([
    ['commitsPerPress', 2, 4],
    ['commitsPerPress', 3, 2],
    ['layoutsPerPress', 6, 1],
  ])
  const approval = {
    counter: 'commitsPerPress',
    before: 3,
    after: 4,
    reason: 'Approved extra accessible label update',
    base: 'a'.repeat(40),
    candidate: 'b'.repeat(40),
    owner: 'thestral-ui',
  } as const
  expect((await runProtocol('pr', driver, [{ ...approval, after: 5 }])).verdict).toBe(
    'FAIL'
  )
  const reviewed = await runProtocol('pr', driver, [approval])
  expect(reviewed.verdict).toBe('PASS')
  expect(reviewed.looks[0].changes[0].reason).toBe(approval.reason)
  const unstable = harness((slot) => {
    const round = example()
    if (slot.arm === 'candidate') round.counters.layoutsPerPress[3]++
    return round
  })
  expect((await runProtocol('aa', unstable)).verdict).toBe('blocked-by-noise')
})

test('nightly retains twenty clean main rounds and derives its median without an outlier veto', async () => {
  const driver = harness((_, i) => example(i === 1 ? 100 : 20))
  const result = await runProtocol('nightly', driver)
  expect(driver.slots).toHaveLength(20)
  expect(driver.slots.every((s) => roleFor(s) === 'parent')).toBeTrue()
  expect(result.verdict).toBe('measured')
  expect('median' in result && result.median.press.p95FrameMs).toBe(20)
})
