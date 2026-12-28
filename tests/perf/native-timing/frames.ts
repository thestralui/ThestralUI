import assert from 'node:assert/strict'

export const journeys = ['press', 'scroll'] as const
export const metrics = [
  'p95FrameMs',
  'deadlineMissFraction',
  'p95InputToCommitMs',
] as const
export type Metrics = Record<(typeof metrics)[number], number>
export type Limits = Record<(typeof journeys)[number], Metrics>
export type Trial = Record<
  (typeof journeys)[number],
  Metrics & { frames: number; inputs: number }
>

export function summarize(frames: string, logcat: string) {
  const times: number[] = [],
    inputs: number[] = [],
    presented: number[] = []
  const seen = new Set<number>()
  let late = 0
  for (const part of frames.split('---PROFILEDATA---')) {
    const [header, ...rows] = part.trim().split(/\r?\n/)
    if (!header.startsWith('Flags,')) continue
    const fields = header.split(',')
    const indexes = ['Flags', 'IntendedVsync', 'FrameCompleted', 'FrameDeadline'].map(
      (k) => fields.indexOf(k)
    )
    assert.ok(
      indexes.every((i) => i >= 0),
      'Incomplete framestats header'
    )
    for (const row of rows) {
      const cells = row.split(',')
      const [flags, start, end, deadline] = indexes.map((i) =>
        /^\d+$/.test(cells[i] ?? '') ? Number(cells[i]) : NaN
      )
      if (
        flags !== 0 ||
        ![start, end, deadline].every(Number.isSafeInteger) ||
        start <= 0 ||
        end <= start ||
        deadline <= start ||
        seen.has(start)
      )
        continue
      seen.add(start)
      times.push((end - start) / 1e6)
      if (end > deadline) late++
    }
  }
  for (const line of new Set(logcat.split(/\r?\n/))) {
    const release = line.match(/\bUldFrameProbe\s*: pressToFrameCommitNs=(\d+)\s*$/)
    if (release) {
      const latency = Number(release[1])
      assert.ok(Number.isSafeInteger(latency) && latency > 0, 'Invalid presentation')
      presented.push(latency / 1e6)
    }
    const ns = Number(
      line.match(/\bUldFrameProbe\s*: inputToFrameCommitNs=(\d+)\s*$/)?.[1]
    )
    if (Number.isSafeInteger(ns) && ns > 0) inputs.push(ns / 1e6)
  }
  // A press is complete when the new label is on screen. DOWN/MOVE samples
  // are still required, but they can precede the JS handler. Archived probes
  // and scrolling have no label presentation callbacks.
  if (presented.length) {
    assert.equal(presented.length, 12, 'Expected 12 presented presses')
  }
  assert.ok(times.length >= 15, 'Need at least 15 frames')
  assert.ok(inputs.length >= 5, 'Need at least 5 input samples')
  const p95 = (xs: number[]) => xs.sort((a, b) => a - b)[Math.ceil(xs.length * 0.95) - 1]
  return {
    frames: times.length,
    inputs: presented.length || inputs.length,
    p95FrameMs: p95(times),
    deadlineMissFraction: late / times.length,
    p95InputToCommitMs: p95(presented.length ? presented : inputs),
  }
}

export function medianTrial(trials: Trial[]): Limits {
  assert.equal(trials.length, 3, 'Expected three timing trials')
  const median = (journey: keyof Trial) =>
    Object.fromEntries(
      metrics.map((k) => [k, trials.map((t) => t[journey][k]).sort((a, b) => a - b)[1]])
    ) as Metrics
  return { press: median('press'), scroll: median('scroll') }
}

export function deriveLimits(reference: Limits): Limits {
  const limit = (m: Metrics) => ({
    p95FrameMs: m.p95FrameMs * 1.25,
    p95InputToCommitMs: m.p95InputToCommitMs * 1.25,
    deadlineMissFraction: m.deadlineMissFraction + 0.03,
  })
  return { press: limit(reference.press), scroll: limit(reference.scroll) }
}

// Gate rule: each journey/metric median must be within its limit. A single trial may
// exceed the limit (host noise), but no trial may pass the outlier ceiling, the limit
// derived once more (1.25x the cap, miss fraction +0.03). With three trials a real
// regression shows in two of them and moves the median.
export function qualify(trials: Trial[], reported: Limits, limits: Limits) {
  assert.deepEqual(
    reported,
    medianTrial(trials),
    'Retained trials disagree with reported median'
  )
  const ceiling = deriveLimits(limits)
  for (const [i, trial] of [...trials, reported].entries()) {
    const median = i === 3
    for (const j of journeys) {
      for (const k of metrics) {
        const n = trial[j][k],
          cap = (median ? limits : ceiling)[j][k]
        assert.ok(
          Number.isFinite(n) && n >= 0 && Number.isFinite(cap) && n <= cap,
          median
            ? `${j} median ${k} ${n} exceeds ${cap}`
            : `${j} trial ${i + 1} ${k} ${n} exceeds outlier ceiling ${cap}`
        )
      }
    }
  }
}
