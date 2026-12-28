import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  chargeWait,
  json,
  validateObservation,
  waitBudget,
  type Observation,
} from './admission'
import { verifyWarmup, type TrialRecord } from './android'
import { systemOf, verifyHardware, type Hardware } from './device'
import {
  deriveLimits,
  journeys,
  metrics,
  medianTrial,
  qualify,
  summarize,
  type Limits,
  type Trial,
} from './frames'
import { apkIdentity, probeBlobs } from './identity'

// Historical receipts used this three-trial format. Keep their strict replay
// and mutation tests for audits. Only relative.ts can qualify a new Android run.
export const pending = 'PENDING-HOST-MEASUREMENT'
export const roles = ['parent', 'candidate'] as const
type Role = (typeof roles)[number]
export type App = {
  commit: string
  apkSha256: string
  entryManifestSha256: string
  nativeSha256: string
  tokensSha256: string
}
export type Session = {
  profile: 'low-end'
  apps: Record<Role, App>
  probes: Record<string, string>
}
type Summary = { trials: Trial[]; median: Limits }
type FirstUse = ReturnType<typeof verifyWarmup>
export type Pair = Record<Role, Summary> & {
  firstUse: { parent: FirstUse; candidate: FirstUse; delta: FirstUse }[]
}
export type Reference = {
  source: App
  system: ReturnType<typeof systemOf>
  rawSha256: string
  trials: Trial[]
  median: Limits
}
export type Budget = {
  probes: Session['probes']
  reference: Reference | typeof pending
  limits: Limits | typeof pending
}

export function verifyReleased(dir: string) {
  const claim = json<{ pid: number; processGroup: number; started: number }>(
    join(dir, 'reservation.json')
  )
  const end = json<{ processGroup: number; at: number; leftovers: number[] }>(
    join(dir, 'reservation-end.json')
  )
  assert.equal(claim.processGroup, claim.pid, 'Timing reservation must own the group')
  assert.equal(end.processGroup, claim.processGroup)
  assert.ok(Number.isSafeInteger(end.at) && end.at >= claim.started)
  assert.deepEqual(end.leftovers, [], 'Unreleased timing workers')
}

export function replay(dir: string, blobs: Session['probes']) {
  assert.ok(
    !existsSync(join(dir, 'final-budget-failure.json')),
    'Failed or interrupted evidence'
  )
  assert.deepEqual(
    readdirSync(dir)
      .filter((p) => /^(?:parent|candidate)-\d+$/.test(p))
      .sort(),
    [1, 2, 3].flatMap((i) => roles.map((role) => role + '-' + i)).sort(),
    'Expected exactly three paired trial directories'
  )
  const session = json<Session>(join(dir, 'session.json')),
    h = json<Hardware>(join(dir, 'hardware.json'))
  const reservation = json<{
    host: string
    directory: string
    processGroup: number
    pid: number
    started: number
  }>(join(dir, 'reservation.json'))
  assert.ok(
    reservation.host &&
      reservation.directory &&
      Number.isSafeInteger(reservation.pid) &&
      reservation.pid > 0 &&
      Number.isSafeInteger(reservation.processGroup) &&
      reservation.processGroup > 0,
    'Missing timing reservation'
  )
  assert.equal(session.profile, 'low-end')
  assert.deepEqual(session.probes, blobs, 'Probe blob mismatch: remeasure')
  verifyHardware(h)
  for (const app of Object.values(session.apps)) {
    assert.match(app.commit, /^[a-f0-9]{40}$/)
    for (const key of [
      'apkSha256',
      'entryManifestSha256',
      'nativeSha256',
      'tokensSha256',
    ] as const)
      assert.match(app[key], /^[a-f0-9]{64}$/)
  }
  assert.notEqual(
    session.apps.parent.commit,
    session.apps.candidate.commit,
    'Expected parent and candidate revisions'
  )
  const raw = createHash('sha256'),
    seen = new Set<string>(),
    pair = {} as Pair
  const trials: Record<Role, Trial[]> = { parent: [], candidate: [] }
  const firstUse: Record<Role, FirstUse[]> = { parent: [], candidate: [] }
  const wait = waitBudget()
  let prev = reservation.started
  for (let index = 1; index <= 3; index++)
    for (const role of roles) {
      const folder = join(dir, role + '-' + index)
      assert.ok(!existsSync(join(folder, 'failure.json')), 'Trial has a recorded failure')
      const record = json<TrialRecord>(join(folder, 'trial.json'))
      assert.equal(record.index, index)
      assert.equal(record.role, role)
      assert.equal(record.bootId, h.bootId, 'Paired trials need the same device boot')
      assert.equal(record.serial, h.serial)
      assert.equal(
        record.installedSha256,
        session.apps[role].apkSha256,
        'Installed APK mismatch'
      )
      assert.ok(
        Number.isSafeInteger(prev) && prev <= record.start,
        'Paired trial order must alternate'
      )
      prev = record.end
      const observation = json<Observation>(join(folder, 'admission.json'))
      assert.equal(observation.host, reservation.host)
      assert.equal(observation.mode, h.renderer === 'host' ? 'local-mac' : 'hosted-linux')
      validateObservation(observation, record.start, record.end)
      chargeWait(
        wait,
        observation.wait[observation.wait.length - 1].at - observation.wait[0].at
      )
      firstUse[role].push(verifyWarmup(folder, record))
      const trial = {} as Trial
      for (const j of journeys) {
        const frames = readFileSync(join(folder, j + '-frames.txt'), 'utf8'),
          inputs = readFileSync(join(folder, j + '-input.txt'), 'utf8')
        const digest = createHash('sha256')
          .update(frames)
          .update('\0')
          .update(inputs)
          .digest('hex')
        assert.ok(!seen.has(digest), 'Duplicated trial trace')
        seen.add(digest)
        if (role === 'parent') raw.update(digest)
        trial[j] = summarize(frames, inputs)
      }
      trials[role].push(trial)
    }
  for (const role of roles)
    pair[role] = { trials: trials[role], median: medianTrial(trials[role]) }
  pair.firstUse = firstUse.parent.map((parent, i) => {
    const candidate = firstUse.candidate[i]
    return {
      parent,
      candidate,
      delta: {
        launchMs: candidate.launchMs - parent.launchMs,
        inputToCommitMs: candidate.inputToCommitMs - parent.inputToCommitMs,
      },
    }
  })
  return { pair, session, h, rawSha256: raw.digest('hex') }
}

export function calibration(result: ReturnType<typeof replay>): Budget {
  const { session, h, rawSha256, pair } = result
  const reference = {
    source: session.apps.parent,
    system: systemOf(h),
    rawSha256,
    ...pair.parent,
  }
  const limits = deriveLimits(reference.median)
  qualify(reference.trials, reference.median, limits)
  return { reference, limits, probes: session.probes }
}
export function verifyBudget(b: Budget, root: string) {
  const profiles = join(root, 'tests/e2e/native/android-profiles.json')
  if (existsSync(profiles)) {
    assert.deepEqual(
      json<{ id: string }[]>(profiles).filter((p) => p.id === 'low-end'),
      [json(join(root, 'tests/perf/android-timing/low-end-profile.json'))],
      'native-timing-budgets low-end profile differs from native-cross-platform'
    )
  }
  assert.deepEqual(b.probes, probeBlobs(root), 'Probe blob mismatch: remeasure')
  if (b.reference === pending) {
    assert.equal(b.limits, pending)
    return
  }
  assert.deepEqual(
    b.limits,
    deriveLimits(medianTrial(b.reference.trials)),
    'Reference limits must be derived'
  )
  const dir = join(root, 'tests/perf/android-timing/reference')
  verifyReleased(dir)
  const result = replay(dir, b.probes)
  assert.deepEqual(
    json<Pair>(join(dir, 'measurements.json')),
    result.pair,
    'Retained measurements differ from raw evidence'
  )
  assert.deepEqual(calibration(result), b, 'Calibration differs from reference evidence')
  comparePair(result.pair, b.limits as Limits)
}
export function comparePair(pair: Pair, limits: Limits) {
  const errors: string[] = []
  for (const role of roles) {
    try {
      qualify(pair[role].trials, pair[role].median, limits)
    } catch (e) {
      errors.push(role + ' ' + String(e))
    }
  }
  // Charge a relative regression only when the incumbent passes its absolute budget.
  if (!errors.some((e) => e.startsWith('parent ')))
    for (const j of journeys) {
      for (const k of ['p95FrameMs', 'p95InputToCommitMs'] as const) {
        if (pair.candidate.median[j][k] > pair.parent.median[j][k] * 1.1)
          errors.push('candidate paired ' + j + ' ' + k + ' exceeds 1.10 × parent')
      }
    }
  if (errors.length)
    throw Error(
      (errors.some((e) => e.startsWith('parent '))
        ? 'Parent also requires investigation; candidate attribution unavailable. '
        : '') + errors.join('\n')
    )
}

export function verifySession(dir: string, budget: Budget) {
  const result = replay(dir, budget.probes)
  assert.deepEqual(
    json<Pair>(join(dir, 'measurements.json')),
    result.pair,
    'Reported trials/median differ from raw evidence'
  )
  assert.ok(
    budget.reference !== pending && budget.limits !== pending,
    'Calibration is pending'
  )
  assert.deepEqual(
    systemOf(result.h),
    budget.reference.system,
    'Reference fingerprint mismatch'
  )
  comparePair(result.pair, budget.limits)
  for (const role of roles) {
    const a = result.session.apps[role]
    assert.deepEqual(
      apkIdentity(join(dir, role + '.apk')),
      { apkSha256: a.apkSha256, entryManifestSha256: a.entryManifestSha256 },
      'Retained APK differs from measured build'
    )
  }
  return result
}

export function reuse(dir: string, budget: Budget, parent: App, candidate: App) {
  verifyReleased(dir)
  const source = json<Session>(join(dir, 'session.json')).apps.candidate
  assert.ok(
    source.commit === parent.commit &&
      source.entryManifestSha256 === parent.entryManifestSha256,
    'Evidence does not belong to the current parent build'
  )
  assert.equal(
    candidate.entryManifestSha256,
    parent.entryManifestSha256,
    'Different APK entry bytes'
  )
  return verifySession(dir, budget).pair.candidate
}

export function protectReference(current: Budget, previous?: Budget) {
  if (!previous || previous.reference === pending) return
  assert.ok(
    current.reference !== pending &&
      current.limits !== pending &&
      previous.limits !== pending,
    'Removed measured native reference'
  )
  for (const j of journeys)
    for (const k of metrics)
      assert.ok(
        current.limits[j][k] <= previous.limits[j][k],
        'Raised native timing limit ' + j + ' ' + k
      )
  if (Object.entries(previous.probes).some(([path, sha]) => current.probes[path] !== sha))
    assert.notEqual(
      current.reference.rawSha256,
      previous.reference.rawSha256,
      'Probe changed without fresh raw reference trials'
    )
}
