import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { json, save } from './admission'
import type { TrialRecord } from './android'
import type { Hardware } from './device'
import { journeys } from './frames'
import { apkIdentity, probeBlobs } from './identity'
import type { Policy } from './nightly'
import { runProtocol, type Slot } from './protocol'
import { readRound, roundPath, verifyRun, type Run } from './relative'

const expected = {
  mode: 'pr',
  profile: 'low-end',
  base: 'a'.repeat(40),
  candidate: 'b'.repeat(40),
} as const
const hardware: Hardware = {
  serial: 'emulator-5700',
  avd: 'thestralui-native-timing-budgets-low-end-test',
  bootId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  cores: '0-1',
  ramKiB: 1950000,
  size: 'Physical size: 720x1600',
  density: 'Physical density: 320',
  heap: '192m',
  abi: 'arm64-v8a',
  fingerprint: 'test fingerprint',
  hostGpu: 'test GPU',
  image: 'system-images;android-36;default;arm64-v8a',
  renderer: 'host',
}

const fixture = (file: string) =>
  readFileSync(join(import.meta.dir, 'fixtures', file), 'utf8')
const xml = (count: number) => `<hierarchy>
  <node resource-id="frame-count" text="Reviewed ${count}" />
  <node resource-id="frame-review" bounds="[0,0][100,100]" />
  <node resource-id="frame-scroll" bounds="[0,100][100,300]" />
  <node resource-id="frame-row-${count ? 12 : 0}" />
</hierarchy>`

// Use real frame dumps and input durations, plus synthetic gesture boundaries,
// counters and release timestamps. Offset individual samples by a few ns so the
// evidence has distinguishable traces while every timing interval stays tight.
function pressTrace(round: number) {
  return fixture('press-input.txt')
    .split('\n')
    .slice(1, 13)
    .map((line, i) =>
      [
        'UldFrameProbe: gesture=' + (i + 5),
        line,
        'ReactNativeJS: UldPress extraRender=0',
        'ReactNativeJS: UldCommit ' + (i + 1),
        'ReactNativeJS: UldLayout ' + (i + 1),
        'UldFrameProbe: presented=' + (i + 5),
        'UldFrameProbe: pressToFrameCommitNs=' + (Number(line.split('=')[1]) + round),
      ].join('\n')
    )
    .join('\n')
}

function app(dir: string, role: string, commit: string) {
  const path = join(dir, role + '.apk')
  execFileSync('python3', [
    '-c',
    `import sys,zipfile
with zipfile.ZipFile(sys.argv[1],"w") as apk:
    apk.writestr("assets/index.android.bundle",sys.argv[2])`,
    path,
    role,
  ])
  return {
    ...apkIdentity(path),
    commit,
    nativeSha256: 'a'.repeat(64),
    tokensSha256: 'b'.repeat(64),
  }
}

async function record(dir: string, regression = false) {
  const probes = probeBlobs(join(import.meta.dir, '../../..'))
  const policy: Policy = {
    probes,
    reference: null,
    limits: null,
    reason: 'Synthetic PR evidence cannot calibrate nightly limits.',
  }
  const apps = {
    parent: app(dir, 'parent', expected.base),
    candidate: app(dir, 'candidate', expected.candidate),
  }
  const run: Run = { mode: 'pr', profile: 'low-end', apps, probes }
  const { serial, bootId, avd: name } = hardware
  const host = 'test-host'
  let at = 100000,
    n = 0
  save(join(dir, 'session.json'), run)
  save(join(dir, 'hardware.json'), hardware)
  save(join(dir, 'device-selection.json'), { serial, name })
  save(join(dir, 'avd-removed.json'), { name, removed: true })
  save(join(dir, 'reservation.json'), {
    host,
    directory: dir,
    pid: 11,
    processGroup: 11,
    started: at,
  })
  const seen = new Set<string>()
  const measured = await runProtocol('pr', {
    delay: async (ms) => {
      at += ms
    },
    capture: async (slot) => {
      const folder = roundPath(dir, ++n)
      mkdirSync(folder)
      const role = slot.phase === 'admission' ? 'parent' : slot.arm
      const trial: TrialRecord = {
        role,
        index: slot.index,
        start: at,
        end: at + 1000,
        serial,
        bootId,
        installedSha256: apps[role].apkSha256,
        scales: [1, 1, 1],
        steps: journeys.flatMap((journey) =>
          Array.from({ length: 12 }, (_, i) => ({ journey, index: i + 1, at: at + 100 }))
        ),
      }
      save(join(folder, 'slot.json'), slot)
      save(join(folder, 'trial.json'), trial)
      save(join(folder, 'host.json'), {
        host,
        samples: [at, at + 1000].map((time) => ({
          at: time,
          load: 0.1,
          cores: 12,
          otherCpu: n === 2 ? 401 : 10,
          pid: 1,
          builds: [],
        })),
      })
      const scroll =
        Array.from(
          { length: 12 },
          (_, i) => 'UldFrameProbe: gesture=' + (17 + i) + '\n'
        ).join('') +
        fixture('scroll-input.txt').replace(
          /Ns=(\d+)/,
          (_, ns) => 'Ns=' + (Number(ns) + n)
        )
      for (const [file, contents] of Object.entries({
        'before.xml': xml(0),
        'warmed.xml': xml(1),
        'pressed.xml': xml(14),
        'first-launch.txt': 'Status: ok\nTotalTime: 300',
        'first-input.txt': fixture('press-input.txt'),
        'press-frames.txt': fixture('press-frames.txt'),
        'scroll-frames.txt': fixture('scroll-frames.txt'),
        'press-input.txt':
          pressTrace(n) + (regression && n === 2 ? '\nReactNativeJS: UldCommit 13' : ''),
        'scroll-counters.txt':
          scroll.trimEnd() +
          '\n' +
          [
            'scrollStart',
            ...Array.from({ length: 12 }, (_, i) => 'scroll=' + (i + 1) + ' frames=1'),
            'scrollDone=12',
          ]
            .map((event) => 'UldFrameProbe: ' + event)
            .join('\n'),
        'scroll-input.txt': scroll,
      }))
        writeFileSync(join(folder, file), contents)
      const round = readRound(folder, run, hardware, host, slot, at, seen)
      save(join(folder, 'result.json'), round)
      at = trial.end
      return round
    },
  })
  expect(n).toBe(12) // All six pairs, including a CPU spike.
  save(join(dir, 'measurements.json'), measured)
  save(join(dir, 'reservation-end.json'), { processGroup: 11, at, leftovers: [] })
  return policy
}

test('PR replay verifies ABBA, the retained spike and the raw evidence behind every result', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'native-timing-pr-'))
  try {
    const policy = await record(dir)
    const replay = () => verifyRun(dir, policy, expected)
    const { result } = await replay()
    expect(result).toMatchObject({ verdict: 'PASS', repeats: 0 })
    expect(result.advisory).toHaveLength(6)
    await expect(
      verifyRun(dir, policy, { ...expected, candidate: expected.base })
    ).rejects.toThrow(/different candidate/)
    const path = (file: string) => join(roundPath(dir, 2), file)
    const reject = async (
      file: string,
      replacement: string | object,
      pattern: RegExp
    ) => {
      const original = readFileSync(file)
      try {
        if (typeof replacement === 'string') writeFileSync(file, replacement)
        else save(file, replacement)
        await expect(replay()).rejects.toThrow(pattern)
      } finally {
        writeFileSync(file, original)
      }
    }
    const slot = json<Slot>(path('slot.json'))
    expect(slot).toMatchObject({ phase: 'comparison', arm: 'candidate', index: 1 })
    await reject(path('slot.json'), { ...slot, arm: 'parent' }, /ABBA/)
    await reject(path('press-input.txt'), pressTrace(1), /Duplicated trial trace/)
    await reject(
      path('press-input.txt'),
      pressTrace(2).replace('extraRender=0', 'extraRender=1'),
      /Wrong press build/
    )
    const scroll = readFileSync(path('scroll-input.txt'), 'utf8')
    await reject(
      path('scroll-input.txt'),
      scroll.replace('gesture=18', 'gesture=19'),
      /12 measured swipes/
    )
    await reject(
      path('scroll-input.txt'),
      scroll + '\nUldFrameProbe: pressToFrameCommitNs=123',
      /Press event/
    )
    await reject(path('scroll-counters.txt'), '', /Expected 12 scroll counters/)
    const counters = readFileSync(path('scroll-counters.txt'), 'utf8')
    await reject(
      path('scroll-counters.txt'),
      readFileSync(join(roundPath(dir, 1), 'scroll-counters.txt'), 'utf8'),
      /different trace/
    )
    await reject(
      path('scroll-counters.txt'),
      counters.replace('frames=1', 'frames=2'),
      /Reported round differs/
    )
    await reject(path('pressed.xml'), xml(12), /Expected Reviewed 14/)
    await reject(
      path('first-launch.txt'),
      'Status: ok\nTotalTime: 301',
      /Reported round differs/
    )
    await reject(path('result.json'), {}, /Reported round differs/)
    await reject(
      join(dir, 'measurements.json'),
      { ...result, verdict: 'FAIL' },
      /verdict differs/
    )
    await reject(
      join(dir, 'avd-removed.json'),
      { name: hardware.avd, removed: false },
      /Unreleased AVD/
    )
    const overlapPath = join(roundPath(dir, 2), 'trial.json')
    const prior = json<TrialRecord>(overlapPath)
    await reject(overlapPath, { ...prior, start: prior.start - 1 }, /missing retry delay/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 30_000)

test('one extra candidate commit in the raw trace fails replay even when all timing metrics pass', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'native-timing-regression-'))
  try {
    const policy = await record(dir, true)
    const { result } = await verifyRun(dir, policy, expected)
    expect(result.verdict).toBe('FAIL')
    expect(result.advisory).toHaveLength(6)
    expect(result.changes).toEqual([
      {
        scenario: 'press',
        counter: 'commitsPerPress',
        round: 1,
        interaction: 12,
        before: 1,
        after: 2,
      },
    ])
    save(join(dir, 'measurements.json'), { ...result, verdict: 'PASS' })
    await expect(verifyRun(dir, policy, expected)).rejects.toThrow(/verdict differs/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 30_000)
