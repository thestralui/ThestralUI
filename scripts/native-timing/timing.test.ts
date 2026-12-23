import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { summarize, qualify, deriveLimits, medianTrial } from './frames'

const raw = (name: string) =>
  readFileSync(join(import.meta.dir, 'fixtures', name), 'utf8')
const frames = raw('press-frames.txt'),
  input = raw('press-input.txt')
function trial() {
  return {
    press: summarize(frames, input),
    scroll: summarize(raw('scroll-frames.txt'), raw('scroll-input.txt')),
  }
}

test('P-17/P-18: replay recorded gfxinfo and commit events, discard flagged/invalid and repeated vsyncs', () => {
  const observed = summarize(frames, input)
  expect(trial()).toEqual({
    press: {
      frames: 24,
      inputs: 15,
      p95FrameMs: 17.066703,
      p95InputToCommitMs: 40.276743,
      deadlineMissFraction: 0,
    },
    scroll: {
      frames: 32,
      inputs: 15,
      p95FrameMs: 21.474047,
      p95InputToCommitMs: 48.63758,
      deadlineMissFraction: 0,
    },
  })
  const oneLate = frames.replace(/^0,.*$/m, (row) => {
    const cells = row.split(',')
    cells[9] = String(Number(cells[17]) - 1)
    return cells.join(',')
  })
  expect(summarize(oneLate, input).deadlineMissFraction).toBe(1 / observed.frames)
  expect(summarize(frames + frames, input + input)).toEqual(observed)
  expect(() => summarize(frames, (input.split('\n')[1] + '\n').repeat(12))).toThrow(
    /5 input/
  )
  expect(() => summarize(frames.replace(/^0,/gm, '1,'), input)).toThrow(/15 frames/)
  expect(() => summarize(frames.replace(/^0,\d+,\d+,/gm, '0,2,,'), input)).toThrow(
    /15 frames/
  )
  expect(() => summarize(frames, input.split('\n').slice(0, 5).join('\n'))).toThrow(
    /5 input/
  )
  expect(() => summarize(frames, input.replace(/=\d+/g, '=0'))).toThrow(/5 input/)
})

test('T-34/P-19/P-21: three independent trials, a derived limit for each metric and a recomputed median', () => {
  const trials = [trial(), trial(), trial()]
  const median = medianTrial(trials)
  const limits = deriveLimits(median)
  expect(limits.press.p95FrameMs).toBe(median.press.p95FrameMs * 1.25)
  expect(limits.scroll.deadlineMissFraction).toBe(
    median.scroll.deadlineMissFraction + 0.03
  )
  qualify(trials, median, limits)
  expect(() => qualify(trials.slice(1), median, limits)).toThrow(/three/)
  expect(() =>
    qualify(trials, { ...median, scroll: { ...median.scroll, p95FrameMs: 0 } }, limits)
  ).toThrow(/median/)
  for (const journey of ['press', 'scroll'] as const) {
    for (const key of [
      'p95InputToCommitMs',
      'p95FrameMs',
      'deadlineMissFraction',
    ] as const) {
      // One noisy trial over the limit is tolerated while the median holds.
      const noisy = structuredClone(trials)
      noisy[1][journey][key] = limits[journey][key] + 0.001
      qualify(noisy, medianTrial(noisy), limits)
      // A spike past the outlier ceiling still fails.
      const spike = structuredClone(trials)
      spike[1][journey][key] = deriveLimits(limits)[journey][key] + 0.001
      expect(() => qualify(spike, medianTrial(spike), limits)).toThrow(
        new RegExp(journey + ' trial 2 ' + key + ' .* outlier ceiling')
      )
      // Two trials over the limit move the median, which fails.
      const regressed = structuredClone(noisy)
      regressed[2][journey][key] = limits[journey][key] + 0.001
      expect(() => qualify(regressed, medianTrial(regressed), limits)).toThrow(
        new RegExp(journey + ' median ' + key)
      )
    }
  }
})

test('native-timing-budgets tolerates the recorded quiet-host scroll outliers', () => {
  const base = trial()
  const limits = deriveLimits(medianTrial([base, base, base]))
  for (const [observed, cap] of [
    [24.35, 22.85],
    [24.89, 22.46],
  ]) {
    const trials = [trial(), trial(), trial()]
    const scale = cap / limits.scroll.p95FrameMs
    trials[0].scroll.p95FrameMs = observed / scale
    qualify(trials, medianTrial(trials), limits)
  }
})
