import { afterAll, expect, test } from 'bun:test'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  contenders,
  groupLeftovers,
  chargeWait,
  waitBudget,
  json,
  reserved,
  save,
  validateObservation,
  type Observation,
} from './admission'
import { type TrialRecord } from './android'
import { verifyHardware, type Hardware } from './device'
import {
  calibration,
  comparePair,
  replay,
  reuse,
  roles,
  verifySession,
  type Session,
} from './evidence'
import { apkIdentity, budgetPath, probeBlobs } from './identity'
import { journeys } from './frames'
import { protectReference } from './evidence'
import { readBrowserTrials } from './browser'

const root = resolve(import.meta.dir, '../../..')
const sample = (at: number) => ({
  at,
  load: 0.1,
  cpus: 2,
  hidIdleMs: 80000,
  contenders: [],
})
const observation = (at: number): Observation => ({
  host: 'unit-test',
  mode: 'local-mac',
  wait: [sample(at)],
  samples: [sample(at + 5000)],
})
const bounds = 'bounds="[10,10][100,100]"'
const row = '<node resource-id="frame-row-0" ' + bounds + ' />'
const xml = (n: number, first: boolean) =>
  '<hierarchy><node resource-id="frame-count" text="Reviewed ' +
  n +
  '" />' +
  ['review', 'scroll']
    .map((id) => '<node resource-id="frame-' + id + '" ' + bounds + ' />')
    .join('') +
  (first ? row : '<node resource-id="frame-row-12" ' + bounds + ' />') +
  '</hierarchy>'

function zip(path: string, content: string, signature: string) {
  execFileSync('python3', [
    '-c',
    "import sys,zipfile\nwith zipfile.ZipFile(sys.argv[1],'w') as z:\n z.writestr('assets/index.android.bundle',sys.argv[2])\n z.writestr('META-INF/KEY.RSA',sys.argv[3])",
    path,
    content,
    signature,
  ])
  return apkIdentity(path)
}

const archives = mkdtempSync(join(tmpdir(), 'native-timing-budgets-apks-'))
afterAll(() => rmSync(archives, { recursive: true, force: true }))
const signed = zip(join(archives, 'candidate.apk'), 'fixture', 'signed')
const resigned = zip(join(archives, 'resigned.apk'), 'fixture', 'new signature')
const modified = zip(join(archives, 'different.apk'), 'different app', 'signed')

// Metadata and the UI tree are synthetic. Only the frames and commit events come from a real device.
function evidence<T>(
  check: (dir: string, session: Session, budget: ReturnType<typeof calibration>) => T
) {
  const dir = mkdtempSync(join(tmpdir(), 'native-timing-budgets-test-'))
  try {
    const probes = probeBlobs(root)
    const identity = signed
    cpSync(join(archives, 'candidate.apk'), join(dir, 'candidate.apk'))
    cpSync(join(dir, 'candidate.apk'), join(dir, 'parent.apk'))
    const app = {
      ...identity,
      nativeSha256: 'a'.repeat(64),
      tokensSha256: 'b'.repeat(64),
    }
    const session: Session = {
      profile: 'low-end',
      probes,
      apps: {
        parent: { ...app, commit: 'a'.repeat(40) },
        candidate: { ...app, commit: 'b'.repeat(40) },
      },
    }
    save(join(dir, 'session.json'), session)
    save(join(dir, 'reservation.json'), {
      host: 'unit-test',
      directory: dir,
      pid: 111,
      processGroup: 111,
      started: 100000,
    })
    save(join(dir, 'reservation-end.json'), {
      processGroup: 111,
      at: 190000,
      leftovers: [],
    })
    const h: Hardware = {
      serial: 'emulator-5554',
      avd: 'thestralui-native-timing-budgets-low-end-test',
      bootId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      cores: '0-1',
      ramKiB: 1950000,
      size: 'Physical size: 720x1600',
      density: 'Physical density: 320',
      heap: '192m',
      abi: 'arm64-v8a',
      fingerprint: 'test fingerprint',
      image: 'system-images;android-36;default;arm64-v8a',
      hostGpu: 'test GPU',
      renderer: 'host',
    }
    save(join(dir, 'hardware.json'), h)
    let step = 0
    for (let index = 1; index <= 3; index++)
      for (const role of roles) {
        const folder = join(dir, role + '-' + index),
          at = 100000 + step * 10000
        mkdirSync(folder)
        save(join(folder, 'admission.json'), observation(at))
        const rec: TrialRecord = {
          role,
          index,
          start: at + 1,
          end: at + 2000,
          serial: h.serial,
          bootId: h.bootId,
          installedSha256: identity.apkSha256,
          scales: [1, 1, 1],
          steps: journeys.flatMap((j) =>
            Array.from({ length: 12 }, (_, i) => ({
              journey: j,
              index: i + 1,
              at: at + 10,
            }))
          ),
        }
        save(join(folder, 'trial.json'), rec)
        for (const [file, contents] of Object.entries({
          'before.xml': xml(0, true),
          'warmed.xml': xml(1, false),
          'pressed.xml': xml(13, false),
          'first-launch.txt': 'Status: ok\nTotalTime: 123',
          'first-input.txt': readFileSync(
            join(import.meta.dir, 'fixtures/press-input.txt'),
            'utf8'
          ),
        }))
          writeFileSync(join(folder, file), contents)
        for (const j of journeys) {
          cpSync(
            join(import.meta.dir, 'fixtures', j + '-frames.txt'),
            join(folder, j + '-frames.txt')
          )
          const input = readFileSync(
            join(import.meta.dir, 'fixtures', j + '-input.txt'),
            'utf8'
          )
            .trim()
            .split('\n')
          input.splice(1 + step, 1)
          writeFileSync(join(folder, j + '-input.txt'), input.join('\n') + '\n')
        }
        step++
      }
    const result = replay(dir, probes),
      budget = calibration(result)
    save(join(dir, 'measurements.json'), result.pair)
    return check(dir, session, budget)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('P-20 rejects disabled animation, an unconsumed warm scroll, missed first press and missing gestures', () =>
  evidence((dir, _, b) => {
    const folder = join(dir, 'candidate-2'),
      path = join(folder, 'trial.json')
    const rec = json<TrialRecord>(path)
    save(path, { ...rec, scales: [1, 0, 1] })
    expect(() => verifySession(dir, b)).toThrow(/animation scales/)
    save(path, { ...rec, steps: rec.steps.slice(1) })
    expect(() => verifySession(dir, b)).toThrow(/12 presses/)
    save(path, rec)
    writeFileSync(join(folder, 'warmed.xml'), xml(1, true))
    expect(() => verifySession(dir, b)).toThrow(/offscreen/)
    writeFileSync(join(folder, 'warmed.xml'), xml(1, false))
    writeFileSync(join(folder, 'first-input.txt'), '')
    expect(() => verifySession(dir, b)).toThrow()
  }))

test('P-21/P-22 rejects recalibration with padded limits, substituted probe, old raw frames or another device', () =>
  evidence((dir, session, b) => {
    const bad = structuredClone(b)
    if (bad.limits === 'PENDING-HOST-MEASUREMENT') throw Error('missing test calibration')
    bad.limits.press.p95FrameMs += 1
    expect(() => protectReference(bad, b)).toThrow(/Raised/)
    bad.limits.press.p95FrameMs -= 1
    bad.probes = {
      ...bad.probes,
      'tests/perf/android-timing/FrameActivity.kt': 'd'.repeat(40),
    }
    expect(() => protectReference({ ...b, probes: bad.probes }, b)).toThrow(/fresh raw/)
    expect(() => replay(dir, bad.probes)).toThrow(/Probe blob/)
    const hardware = json<Hardware>(join(dir, 'hardware.json'))
    expect(() => verifyHardware({ ...hardware, cores: '0-3' })).toThrow()
    save(join(dir, 'hardware.json'), { ...hardware, fingerprint: 'other' })
    expect(() => verifySession(dir, b)).toThrow(/fingerprint/)
    expect(session.probes).toEqual(probeBlobs(root))
  }))

test('P-23 rejects HID activity, busy CPUs, missing coverage and admission timeout', () => {
  const budget = waitBudget()
  chargeWait(budget, 700000)
  expect(() => chargeWait(budget, 500001)).toThrow(/20 minutes/)
  const verify = (o: Observation) => validateObservation(o, 100001, 100900)
  for (const change of [{ load: 2 }, { hidIdleMs: 0 }, { at: 115001 }, { at: 100010 }]) {
    const o = observation(100000)
    Object.assign(o.samples[0], change)
    expect(() => verify(o)).toThrow()
  }
  const o = observation(100000)
  o.wait[0].hidIdleMs = 59999
  expect(() => verify(o)).toThrow(/Busy/)
  o.wait.unshift(sample(1))
  o.wait[1].at = 1300000
  expect(() => verify(o)).toThrow(/Busy/)
})

test('P-24 excludes competing VMs, simulators, builds and a leftover reservation', async () => {
  expect(
    contenders(
      '5 1 emulator -avd test\n6 5 /tools/qemu-system-aarch64 -no-window\n7 1 /tools/launchd_sim\n8 1 java org.gradle.launcher.daemon.bootstrap.GradleDaemon\n9 1 /tools/vfkit',
      5
    )
  ).toEqual(['pid 7', 'pid 8', 'pid 9'])
  expect(groupLeftovers('7 7 bun\n8 7 /usr/bin/ps\n9 7 node\n10 1 node', 7)).toEqual([9])
  const o = observation(100000)
  o.samples[0].contenders = ['pid 9']
  expect(() => validateObservation(o, 100001, 100900)).toThrow(/Another VM/)
  const temp = mkdtempSync(join(tmpdir(), 'native-timing-budgets-lock-'))
  try {
    const lock = join(temp, 'lock'),
      dir = join(temp, 'evidence')
    writeFileSync(lock, 'interrupted worker')
    await expect(
      reserved(
        dir,
        async () => {
          throw Error('Work started')
        },
        lock
      )
    ).rejects.toThrow(/EEXIST/)
    expect(readFileSync(lock, 'utf8')).toBe('interrupted worker')
    expect(readFileSync(join(dir, 'final-budget-failure.json'), 'utf8')).toContain(
      'EEXIST'
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test('P-24 releases an uninitialized reservation when its process group lookup fails', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'native-timing-budgets-claim-'))
  const lock = join(temp, 'lock')
  const dir = join(temp, 'evidence')
  const originalPath = process.env.PATH
  try {
    process.env.PATH = temp
    const attempt = reserved(
      dir,
      async () => {
        throw Error('Work started')
      },
      lock
    )
    process.env.PATH = originalPath
    await expect(attempt).rejects.toMatchObject({
      code: 'ENOENT',
      spawnargs: ['-o', 'pgid=', '-p', String(process.pid)],
    })
    expect(existsSync(lock)).toBe(false)
    expect(existsSync(join(dir, 'final-budget-failure.json'))).toBe(true)
    expect(existsSync(join(dir, 'reservation-end.json'))).toBe(false)
  } finally {
    process.env.PATH = originalPath
    rmSync(temp, { recursive: true, force: true })
  }
})

test('P-24 keeps the measurement error when leftover workers also fail the reservation', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'native-timing-budgets-leftover-'))
  const lock = join(temp, 'lock')
  const dir = join(temp, 'evidence')
  const originalPath = process.env.PATH
  // Fake ps: this process leads its group and one worker is left in it.
  writeFileSync(
    join(temp, 'ps'),
    `#!/bin/sh\ncase "$*" in *pgid=,comm=*) echo "424242 ${process.pid} node";; *) echo ${process.pid};; esac\n`,
    { mode: 0o755 }
  )
  try {
    process.env.PATH = temp + ':' + originalPath
    await expect(
      reserved(
        dir,
        async () => {
          throw Error('scroll trial 1 p95FrameMs exceeds')
        },
        lock
      )
    ).rejects.toThrow(/scroll trial 1/)
    const failure = json<{ error: string; leftoverError: string }>(
      join(dir, 'final-budget-failure.json')
    )
    expect(failure.error).toContain('scroll trial 1')
    expect(failure.leftoverError).toContain('still has workers')
  } finally {
    process.env.PATH = originalPath
    rmSync(temp, { recursive: true, force: true })
  }
})

test('P-25 only reuses revalidated parent bytes, permits re-signing and rejects a changed bundle', () =>
  evidence((dir, s, b) => {
    const parent = s.apps.candidate,
      other = resigned
    const candidate = { ...parent, ...other, commit: 'c'.repeat(40) }
    expect(candidate.apkSha256).not.toBe(parent.apkSha256)
    expect(reuse(dir, b, parent, candidate).trials.length).toBe(3)
    const changed = modified
    expect(() => reuse(dir, b, parent, { ...candidate, ...changed })).toThrow(
      /Different APK/
    )
    expect(() => reuse(dir, b, { ...parent, commit: 'f'.repeat(40) }, candidate)).toThrow(
      /current parent/
    )
    if (b.limits === 'PENDING-HOST-MEASUREMENT') throw Error('missing test calibration')
    b.limits.scroll.p95InputToCommitMs = 0
    expect(() => reuse(dir, b, parent, candidate)).toThrow(/p95InputToCommitMs/)
  }))

test('P-26 fails a relative regression and a shared failure, rejects a reboot between arms', () =>
  evidence((dir, _, b) => {
    const { pair } = verifySession(dir, b)
    expect(pair.firstUse).toHaveLength(3)
    const firstUseFile = join(dir, 'candidate-1/first-launch.txt')
    writeFileSync(firstUseFile, 'Status: ok\nTotalTime: 456')
    expect(() => verifySession(dir, b)).toThrow(/Reported trials/)
    writeFileSync(firstUseFile, 'Status: ok\nTotalTime: 123')
    if (b.limits === 'PENDING-HOST-MEASUREMENT') throw Error('missing test calibration')
    const change = structuredClone(pair),
      actual = pair.parent.median.press.p95FrameMs * 1.11
    for (const t of change.candidate.trials) t.press.p95FrameMs = actual
    change.candidate.median.press.p95FrameMs = actual
    expect(() => comparePair(change, b.limits as typeof pair.parent.median)).toThrow(
      /candidate paired/
    )
    const bad = structuredClone(b.limits)
    bad.press.p95FrameMs = 0
    expect(() => comparePair(pair, bad)).toThrow(
      /attribution unavailable[\s\S]+parent[\s\S]+candidate/
    )
    const path = join(dir, 'candidate-3', 'trial.json'),
      record = json<TrialRecord>(path)
    save(path, { ...record, bootId: 'other' })
    expect(() => verifySession(dir, b)).toThrow(/same device boot/)
  }))

test('P-27/T-34 rejects missing, interrupted, duplicated or substituted trial evidence', () =>
  evidence((dir, _, b) => {
    const extra = join(dir, 'candidate-4')
    mkdirSync(extra)
    expect(() => verifySession(dir, b)).toThrow(/exactly three/)
    rmSync(extra, { recursive: true })
    const file = join(dir, 'measurements.json'),
      saved = readFileSync(file)
    save(file, {})
    expect(() => verifySession(dir, b)).toThrow(/Reported trials/)
    writeFileSync(file, saved)
    const failure = join(dir, 'final-budget-failure.json')
    save(failure, { error: 'interrupted' })
    expect(() => verifySession(dir, b)).toThrow(/interrupted/)
    rmSync(failure)
    cpSync(
      join(dir, 'parent-1', 'press-input.txt'),
      join(dir, 'candidate-1', 'press-input.txt')
    )
    expect(() => verifySession(dir, b)).toThrow(/Duplicated/)
    rmSync(join(dir, 'parent-1', 'press-frames.txt'))
    expect(() => verifySession(dir, b)).toThrow(/press-frames/)
  }))

test('gate runner CLI fails after a pinned fixture edit in a temporary plain source tree', () => {
  const dir = mkdtempSync(join(tmpdir(), 'native-timing-budgets-gate-'))
  try {
    for (const path of Object.keys(probeBlobs(root)).concat([
      budgetPath,
      'repo/ci/baselines/native-timing.json',
    ])) {
      cpSync(join(root, path), join(dir, path), { recursive: true })
    }
    mkdirSync(join(dir, 'repo/ci/probes'))
    symlinkSync(
      join(root, 'repo/ci/probes/native-timing.gate.ts'),
      join(dir, 'repo/ci/probes/native-timing.gate.ts')
    )
    const run = () =>
      spawnSync(
        process.execPath,
        [join(root, 'repo/ci/probes/run.ts'), 'native-timing'],
        {
          cwd: dir,
          env: {
            ...process.env,
            NATIVE_TIMING_BUDGETS_EVIDENCE_DIR: '',
            NATIVE_TIMING_BUDGETS_BASE_REF: '',
          },
          encoding: 'utf8',
        }
      )
    expect(run().status).toBe(0)
    writeFileSync(join(dir, 'tests/perf/android-timing/FrameFixture.tsx'), 'changed')
    const failed = run()
    expect(failed.status).toBe(1)
    expect(failed.stderr).toContain('Probe blob mismatch')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('performance-budgets evidence rejects missing, overlapping and contaminated browser trials without launching Chromium', () => {
  const dir = mkdtempSync(join(tmpdir(), 'native-timing-budgets-web-test-'))
  try {
    save(join(dir, 'reservation.json'), { host: 'unit-test', started: 100000 })
    for (let i = 1; i <= 3; i++) {
      const at = 100000 + i * 10000,
        folder = join(dir, 'browser-' + i)
      mkdirSync(folder)
      save(join(folder, 'admission.json'), observation(at))
      save(join(folder, 'trial.json'), {
        index: i,
        start: at,
        end: at + 1000,
        trial: { system: {}, metrics: {} },
      })
    }
    expect(readBrowserTrials(dir).length).toBe(3)
    const extra = join(dir, 'browser-4')
    mkdirSync(extra)
    expect(() => readBrowserTrials(dir)).toThrow(/exactly three/)
    rmSync(extra, { recursive: true })
    const path = join(dir, 'browser-2/trial.json'),
      record = json<{ start: number }>(path)
    save(path, { ...record, start: 100000 })
    expect(() => readBrowserTrials(dir)).toThrow(/overlap/)
    save(path, record)
    const o = observation(120000)
    o.samples[0].load = o.samples[0].cpus
    save(join(dir, 'browser-2/admission.json'), o)
    expect(() => readBrowserTrials(dir)).toThrow(/Contaminated/)
    rmSync(join(dir, 'browser-1/trial.json'))
    expect(() => readBrowserTrials(dir)).toThrow(/trial.json/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
