import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pressCounters, scrollCounters } from './android'
import { summarize } from './frames'

const input = Array.from({ length: 12 }, (_, i) =>
  [
    'UldFrameProbe: gesture=' + (i + 5),
    'UldFrameProbe: inputToFrameCommitNs=16000000',
    'ReactNativeJS: UldCommit ' + (2 * i + 10),
    'ReactNativeJS: UldPress extraRender=0',
    'ReactNativeJS: UldCommit ' + (2 * i + 11),
    'ReactNativeJS: UldLayout ' + (i + 12),
    'UldFrameProbe: presented=' + (i + 5),
    'UldFrameProbe: pressToFrameCommitNs=' + (29_000_000 + i * 1_000_000),
  ]
    .map((event, j) => '12-27 09:00:0' + j + '.' + i + ' 1234 1234 I ' + event)
    .join('\n')
).join('\n')

test('press measurements count work per gesture, including the handler-to-visible update', () => {
  expect(pressCounters(input)).toEqual({
    commitsPerPress: Array(12).fill(2),
    layoutsPerPress: Array(12).fill(1),
  })
  const extra = input + '\nReactNativeJS: UldCommit 34\nReactNativeJS: UldLayout 24'
  expect(pressCounters(extra).commitsPerPress.at(-1)).toBe(3)
  expect(pressCounters(extra).layoutsPerPress.at(-1)).toBe(2)
  const frames = readFileSync(join(import.meta.dir, 'fixtures/press-frames.txt'), 'utf8')
  expect(summarize(frames, input)).toMatchObject({ inputs: 12, p95InputToCommitMs: 40 })
  expect(() =>
    summarize(frames, input.replace('pressToFrameCommitNs=', 'lost='))
  ).toThrow(/12 presented/)
})

test('missing, duplicated and misattributed interaction telemetry cannot qualify', () => {
  for (const invalid of [
    input.replace('gesture=5', 'gesture=4'),
    input.replace('presented=6', 'presented=5'),
    input.replace('UldCommit 11', 'UldCommit 10'),
    input.replaceAll('UldCommit', 'missing'),
    input.replace('UldLayout 12', 'missing'),
    input.replace('UldLayout 13', 'UldLayout 12'),
    input.replace('UldPress extraRender=0', 'missing'),
    input.replace('pressToFrameCommitNs=29000000', 'pressToFrameCommitNs=0'),
    input.replace('gesture=15', 'missing'),
    input + '\nUldFrameProbe: presented=15',
  ])
    expect(() => pressCounters(invalid)).toThrow()
})

test('a canary must run its injected handler on all 12 measured presses', () => {
  const canary = input.replaceAll('extraRender=0', 'extraRender=1')
  expect(pressCounters(canary, true)).toEqual(pressCounters(input))
  expect(() => pressCounters(canary)).toThrow(/Wrong press build/)
  expect(() => pressCounters(input, true)).toThrow(/Wrong press build/)
  expect(() =>
    pressCounters(canary.replace('extraRender=1', 'extraRender=0'), true)
  ).toThrow(/Wrong press build/)
})

test('scroll counters require all 12 committed moves, in order and within bounds', () => {
  const trace = [
    'scrollStart',
    ...Array.from({ length: 12 }, (_, i) => 'scroll=' + (i + 1) + ' frames=' + (i + 2)),
    'scrollDone=12',
  ]
    .map((event) => 'UldFrameProbe: ' + event)
    .join('\n')
  expect(scrollCounters(trace)).toEqual(Array.from({ length: 12 }, (_, i) => i + 2))
  for (const invalid of [
    trace.replace('scroll=2 ', 'scroll=1 '),
    trace.replace('frames=2', 'frames=0'),
    trace.replace('frames=2', 'frames=9007199254740992'),
    trace.replace('scrollDone=12', 'scrollDone=11'),
    trace.replace('scrollStart', ''),
    trace + '\nUldFrameProbe: scroll=13 frames=1',
  ])
    expect(() => scrollCounters(invalid)).toThrow()
})
