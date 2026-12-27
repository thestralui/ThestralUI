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

export function verifyWarmup(dir: string, record: TrialRecord, warmPresses: 1 | 2 = 1) {
  assert.deepEqual(record.scales, [1, 1, 1], 'System animation scales')
  const read = (path: string) => readFileSync(join(dir, path), 'utf8')
  const first = read('before.xml'),
    warmed = read('warmed.xml')
  verifyScroll(first, warmed)
  count(read('pressed.xml'), 12 + warmPresses)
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

// Two warm taps and two warm swipes precede gesture 5. The final log
// snapshot contains the complete journey in native event order.
export function pressCounters(input: string, canary = false) {
  const commitsPerPress: number[] = []
  const layoutsPerPress: number[] = []
  let presented = false,
    handled = false,
    timed = false
  let lastCommit: number | undefined, lastLayout: number | undefined
  const finish = () => {
    assert.ok(handled && presented && timed, 'Missing press handler or visible commit')
    assert.ok(commitsPerPress.at(-1), 'Missing React Profiler commits')
    assert.ok(layoutsPerPress.at(-1), 'Missing Fabric layout passes')
  }
  for (const line of input.split(/\r?\n/)) {
    const event = line.match(/\b(UldFrameProbe|ReactNativeJS)\s*:\s*(.+)$/)
    if (!event) continue
    const [, tag, value] = event
    const index = commitsPerPress.length - 1
    assert.ok(index >= 0 || value === 'gesture=5', 'Event outside measured presses')
    if (tag === 'ReactNativeJS') {
      if (value.startsWith('UldCommit ')) {
        assert.match(value, /^UldCommit [1-9]\d*$/)
        const commit = Number(value.slice('UldCommit '.length))
        if (lastCommit !== undefined)
          assert.equal(commit, lastCommit + 1, 'Missing or repeated commit')
        lastCommit = commit
        commitsPerPress[index]++
      } else if (value.startsWith('UldLayout ')) {
        assert.match(value, /^UldLayout [1-9]\d*$/)
        const layout = Number(value.slice('UldLayout '.length))
        if (lastLayout !== undefined)
          assert.equal(layout, lastLayout + 1, 'Missing or repeated Fabric pass')
        lastLayout = layout
        layoutsPerPress[index]++
      } else if (value.startsWith('UldPress ')) {
        assert.equal(
          value,
          'UldPress extraRender=' + Number(canary),
          'Wrong press build variant'
        )
        assert.ok(!handled, 'Duplicate press handler')
        handled = true
      }
    } else if (value.startsWith('gesture=')) {
      if (index >= 0) finish()
      assert.equal(value, 'gesture=' + (index + 6), 'Press gesture order')
      commitsPerPress.push(0)
      layoutsPerPress.push(0)
      handled = presented = timed = false
    } else if (value.startsWith('presented=')) {
      assert.equal(value, 'presented=' + (index + 5), 'Unattributed visible commit')
      assert.ok(handled && !presented, 'Unexpected visible commit')
      presented = true
    } else if (value.startsWith('pressToFrameCommitNs=')) {
      assert.match(value, /^pressToFrameCommitNs=[1-9]\d*$/)
      assert.ok(presented && !timed, 'Unexpected press timing')
      timed = true
    }
  }
  assert.equal(commitsPerPress.length, 12, 'Expected 12 press gestures')
  finish()
  return { commitsPerPress, layoutsPerPress }
}

export function scrollCounters(input: string) {
  const events = Array.from(input.matchAll(/\bUldFrameProbe\s*: (scroll.*)$/gm), (m) =>
    m[1].trim()
  )
  assert.equal(events.length, 14, 'Expected 12 scroll counters and both boundaries')
  assert.equal(events[0], 'scrollStart')
  assert.equal(events.at(-1), 'scrollDone=12')
  return events.slice(1, -1).map((event, i) => {
    const match = event.match(/^scroll=(\d+) frames=([1-9]\d*)$/)
    assert.ok(match && Number(match[1]) === i + 1, 'Missing or misordered scroll frames')
    const frames = Number(match[2])
    assert.ok(Number.isSafeInteger(frames), 'Invalid scroll frames')
    return frames
  })
}

export function readCounters(dir: string, canary = false) {
  return {
    ...pressCounters(readFileSync(join(dir, 'press-input.txt'), 'utf8'), canary),
    framesPerScroll: scrollCounters(
      readFileSync(join(dir, 'scroll-counters.txt'), 'utf8')
    ),
  }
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
  // Scope logcat to this run's process. Clearing the device-wide buffer would
  // destroy unrelated diagnostics, particularly on a physical phone.
  let pid: string
  const log = (firstGesture: number) => {
    const lines = device(
      'logcat',
      '-d',
      '-v',
      'threadtime,usec',
      '--pid=' + pid,
      '-s',
      'UldFrameProbe:I',
      'ReactNativeJS:I'
    ).split(/\r?\n/)
    const marker = new RegExp('UldFrameProbe\\s*: gesture=' + firstGesture + '$')
    let index = lines.length - 1
    while (index >= 0 && !marker.test(lines[index])) index--
    assert.ok(index >= 0, 'Logcat lost gesture ' + firstGesture)
    return lines.slice(index).join('\n')
  }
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
    if (h.serial.startsWith('emulator-')) shell('settings', 'put', 'global', scale, '1.0')
    record.scales.push(Number(shell('settings', 'get', 'global', scale)))
    meta()
  }
  assert.deepEqual(record.scales, [1, 1, 1], 'System animation scales')
  keep(
    'first-launch.txt',
    shell('am', 'start', '-S', '-W', '-n', appId + '/.FrameActivity')
  )
  pid = shell('pidof', '-s', appId)
  assert.match(pid, /^[1-9]\d*$/)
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
  keep('first-input.txt', log(1))
  swipe(true)
  const warmed = dump()
  keep('warmed.xml', warmed)
  verifyScroll(tree, warmed)
  swipe(false)
  await sleep(500)
  // Settle deferred updates from the first interaction after a scroll.
  tap()
  await sleep(1000)
  for (const journey of journeys) {
    shell('dumpsys', 'gfxinfo', appId, 'reset')
    // gfxinfo has a bounded ring. Spool it after each action and deduplicate vsyncs on replay.
    const snapshot = () => {
      appendFileSync(join(dir, journey + '-frames.txt'), frames() + '\n')
      keep(journey + '-input.txt', log(journey === 'press' ? 5 : 17))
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
  // After the timed flings, count actual draws for fixed-distance moves.
  // Keep this trace separate so it cannot affect the calibrated timing sample.
  shell('input', 'keyevent', 'KEYCODE_F9')
  deadline = Date.now() + 30000
  for (;;) {
    const trace = log(17)
    if (/UldFrameProbe\s*: scrollDone=12\s*$/m.test(trace)) {
      keep('scroll-counters.txt', trace)
      scrollCounters(trace)
      break
    }
    assert.ok(Date.now() < deadline, 'Scroll frame probe did not finish')
    await sleep(250)
  }
  record.end = Date.now()
  meta()
  verifyWarmup(dir, record, 2)
}
