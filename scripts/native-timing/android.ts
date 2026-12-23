import assert from 'node:assert/strict'
import { appendFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { appId } from './build'
import { save } from './admission'
import { journeys } from './frames'
import type { Device, Hardware } from './device'

export const scales = [
  'window_animation_scale',
  'transition_animation_scale',
  'animator_duration_scale',
]
export type Step = { journey: 'press' | 'scroll'; index: number; at: number }
export type TrialRecord = {
  role: 'parent' | 'candidate'
  index: number
  start: number
  end: number
  serial: string
  bootId: string
  installedSha256: string
  scales: number[]
  steps: Step[]
}

function node(xml: string, id: string) {
  return [...xml.matchAll(/<node\b[^>]*>/g)]
    .map((m) => m[0])
    .find(
      (el) =>
        el
          .match(/\bresource-id="([^"]+)"/)?.[1]
          .split('/')
          .pop() === id
    )
}
function bounds(xml: string, id: string) {
  const m = node(xml, id)?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
  assert.ok(m, 'Missing ' + id + ' bounds')
  const [x, y, right, bottom] = m.slice(1).map(Number)
  assert.ok(right > x && bottom > y, 'Empty ' + id)
  return {
    x: Math.floor((x + right) / 2),
    y: Math.floor((y + bottom) / 2),
    top: Math.floor(y + 0.2 * (bottom - y)),
    bottom: Math.floor(bottom - 0.2 * (bottom - y)),
  }
}
function count(xml: string, n: number) {
  assert.ok(
    node(xml, 'frame-count')?.match(
      new RegExp('(?:text|content-desc)="Reviewed ' + n + '"')
    ),
    'Expected Reviewed ' + n
  )
}
function verifyScroll(first: string, warmed: string) {
  count(first, 0)
  bounds(first, 'frame-review')
  bounds(first, 'frame-scroll')
  assert.ok(node(first, 'frame-row-0'), 'First row initially missing')
  count(warmed, 1)
  bounds(warmed, 'frame-scroll')
  assert.ok(!node(warmed, 'frame-row-0'), 'Warm scroll did not move row 0 offscreen')
  assert.match(
    warmed,
    /resource-id="(?:[^"]*\/)?frame-row-[1-9]\d*"/,
    'Warm scroll must reveal another row'
  )
}

export function verifyWarmup(dir: string, record: TrialRecord) {
  assert.deepEqual(record.scales, [1, 1, 1], 'System animation scales')
  const read = (path: string) => readFileSync(join(dir, path), 'utf8')
  const first = read('before.xml'),
    warmed = read('warmed.xml')
  verifyScroll(first, warmed)
  count(read('pressed.xml'), 13)
  const launch = read('first-launch.txt')
  assert.match(launch, /^Status: ok$/m)
  const launchMs = Number(launch.match(/^TotalTime: ([1-9]\d*)$/m)?.[1])
  const inputNs = Number(
    read('first-input.txt').match(
      /UldFrameProbe\s*: inputToFrameCommitNs=([1-9]\d*)\s*$/m
    )?.[1]
  )
  assert.ok(
    Number.isSafeInteger(launchMs) && Number.isSafeInteger(inputNs),
    'Missing first-use timing'
  )
  let previous = record.start
  assert.equal(record.steps.length, 24, 'Expected 12 presses and 12 swipes')
  record.steps.forEach((s, i) => {
    assert.equal(s.journey, journeys[Math.floor(i / 12)])
    assert.equal(s.index, (i % 12) + 1)
    assert.ok(
      Number.isSafeInteger(s.at) && s.at >= previous && s.at <= record.end,
      'Step outside trial'
    )
    previous = s.at
  })
  return { launchMs, inputToCommitMs: inputNs / 1e6 }
}

export async function captureTrial(
  device: Device,
  h: Hardware,
  dir: string,
  record: TrialRecord
) {
  const shell = (...args: string[]) => device('shell', ...args)
  const keep = (name: string, data: string) => {
    const path = join(dir, name)
    writeFileSync(path + '.partial', data + '\n')
    renameSync(path + '.partial', path)
  }
  const log = () =>
    device('logcat', '-d', '-v', 'threadtime,usec', '-s', 'UldFrameProbe:I')
  const frames = () => shell('dumpsys', 'gfxinfo', appId, 'framestats')
  const dump = () => {
    shell('uiautomator', 'dump', '/data/local/tmp/native-timing-budgets-frame.xml')
    return shell('cat', '/data/local/tmp/native-timing-budgets-frame.xml')
  }
  const meta = () => save(join(dir, 'trial.json'), record)
  record.start = Date.now()
  meta()
  assert.equal(shell('cat', '/proc/sys/kernel/random/boot_id'), h.bootId)
  for (const scale of scales) {
    shell('settings', 'put', 'global', scale, '1.0')
    record.scales.push(Number(shell('settings', 'get', 'global', scale)))
    meta()
  }
  assert.deepEqual(record.scales, [1, 1, 1], 'System animation scales')
  device('logcat', '-c')
  keep(
    'first-launch.txt',
    shell('am', 'start', '-S', '-W', '-n', appId + '/.FrameActivity')
  )
  let tree = dump(),
    deadline = Date.now() + 30000
  while (!node(tree, 'frame-review') && Date.now() < deadline) {
    await sleep(300)
    tree = dump()
  }
  keep('before.xml', tree)
  const button = bounds(tree, 'frame-review'),
    list = bounds(tree, 'frame-scroll')
  const tap = () =>
    shell(
      'input',
      'swipe',
      String(button.x),
      String(button.y),
      String(button.x),
      String(button.y),
      '80'
    )
  const swipe = (up: boolean) =>
    shell(
      'input',
      'swipe',
      String(list.x),
      String(up ? list.bottom : list.top),
      String(list.x),
      String(up ? list.top : list.bottom),
      '360'
    )
  tap()
  await sleep(300)
  keep('first-input.txt', log())
  swipe(true)
  const warmed = dump()
  keep('warmed.xml', warmed)
  verifyScroll(tree, warmed)
  swipe(false)
  await sleep(500)
  for (const journey of journeys) {
    device('logcat', '-c')
    shell('dumpsys', 'gfxinfo', appId, 'reset')
    // gfxinfo has a bounded ring. Spool it after each action and deduplicate vsyncs on replay.
    const snapshot = () => {
      appendFileSync(join(dir, journey + '-frames.txt'), frames() + '\n')
      appendFileSync(join(dir, journey + '-input.txt'), log() + '\n')
    }
    try {
      for (let i = 0; i < 12; i++) {
        if (journey === 'press') tap()
        else swipe(i % 2 === 0)
        await sleep(journey === 'press' ? 210 : 180)
        snapshot()
        record.steps.push({ journey, index: i + 1, at: Date.now() })
        meta()
      }
      await sleep(400)
    } finally {
      snapshot()
    }
    if (journey === 'press') keep('pressed.xml', dump())
  }
  record.end = Date.now()
  meta()
  verifyWarmup(dir, record)
}
