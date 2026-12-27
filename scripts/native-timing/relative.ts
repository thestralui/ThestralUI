import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { json } from './admission'
import { readCounters, verifyWarmup, type TrialRecord } from './android'
import { verifyHardware, type Hardware } from './device'
import { verifyReleased, type App } from './evidence'
import { journeys, summarize, type Trial } from './frames'
import { apkIdentity, budgetPath } from './identity'
import type { Policy, Profile } from './nightly'
import { validateNoise, type RoundObservation } from './noise'
import { runProtocol, type Mode, type Slot } from './protocol'

export type Run = {
  mode: Mode
  profile: Profile
  apps: { parent: App; candidate?: App }
  probes: Policy['probes']
}

export const roleFor = (slot: Slot) => (slot.phase === 'comparison' ? slot.arm : 'parent')
export const roundPath = (dir: string, n: number) => join(dir, 'round-' + n)
export function readRound(
  dir: string,
  run: Run,
  h: Hardware,
  host: string,
  slot: Slot,
  earliest: number,
  seen: Set<string>
) {
  assert.deepEqual(
    json(join(dir, 'slot.json')),
    slot,
    'Unexpected ABBA order or repeated round'
  )
  assert.ok(!existsSync(join(dir, 'failure.json')), 'Failed round')
  const rec = json<TrialRecord>(join(dir, 'trial.json'))
  const role = roleFor(slot)
  assert.equal(rec.role, role)
  assert.equal(rec.index, slot.index)
  assert.equal(rec.serial, h.serial)
  assert.equal(rec.bootId, h.bootId, 'Rounds require the same device boot')
  assert.equal(rec.installedSha256, run.apps[role]?.apkSha256, 'Installed APK mismatch')
  assert.ok(rec.start >= earliest, 'Overlapping rounds or missing retry delay')
  const firstUse = verifyWarmup(dir, rec, 2)
  const observation = json<RoundObservation>(join(dir, 'host.json'))
  const spikes = validateNoise(observation, host, rec.start, rec.end)
  const trial = {} as Trial
  const digests = []
  for (const j of journeys) {
    const frames = readFileSync(join(dir, j + '-frames.txt'), 'utf8')
    const events = readFileSync(join(dir, j + '-input.txt'), 'utf8')
    if (j === 'scroll') {
      const gestures = Array.from(
        events.matchAll(/\bUldFrameProbe\s*: gesture=(\d+)\s*$/gm),
        (m) => Number(m[1])
      )
      assert.deepEqual(
        gestures,
        Array.from({ length: 12 }, (_, i) => 17 + i),
        'Expected 12 measured swipes in order'
      )
      assert.doesNotMatch(
        events,
        /UldFrameProbe\s*: (?:presented|pressToFrameCommitNs)=/,
        'Press event in scroll trace'
      )
    }
    const digest = createHash('sha256')
      .update(frames)
      .update('\0')
      .update(events)
      .digest('hex')
    assert.ok(!seen.has(digest), 'Duplicated trial trace')
    seen.add(digest)
    digests.push(digest)
    trial[j] = summarize(frames, events)
  }
  const counters = readCounters(dir, role === 'candidate' && run.mode === 'canary')
  return {
    trial,
    counters,
    firstUse,
    spikes,
    durationMs: rec.end - rec.start,
    end: rec.end,
    digests,
  }
}

// A commit cannot contain its own SHA. Review the measured candidate first,
// then allow a follow-up commit changing the approval ledger alone.
export function approvalsFor(run: Run, policy: Policy) {
  const candidate = run.apps.candidate?.commit
  if (!candidate || run.mode !== 'pr') return []
  return policy.counterApprovals.filter((row) => {
    if (row.base !== run.apps.parent.commit) return false
    if (row.candidate === candidate) return true
    assert.match(candidate, /^[0-9a-f]{40}$/)
    assert.match(row.candidate, /^[0-9a-f]{40}$/)
    const git = (...args: string[]) =>
      spawnSync('git', args, { stdio: 'ignore' }).status === 0
    return (
      git('merge-base', '--is-ancestor', row.candidate, candidate) &&
      git(
        'diff',
        '--quiet',
        row.candidate,
        candidate,
        '--',
        '.',
        ':(exclude)' + budgetPath
      )
    )
  })
}

// Do not accept saved summaries on trust. Require exactly the trace sequence
// that collecting these raw rounds would have produced, including spike retries.
export async function verifyRun(
  dir: string,
  policy: Policy,
  expected: {
    mode: Mode
    base: string
    candidate?: string
    profile: Profile
  }
) {
  verifyReleased(dir)
  assert.ok(
    !existsSync(join(dir, 'final-budget-failure.json')),
    'Failed or interrupted evidence'
  )
  const reservation = json<{
    host: string
    directory: string
    started: number
    pid: number
  }>(join(dir, 'reservation.json'))
  const end = json<{ at: number }>(join(dir, 'reservation-end.json')).at
  assert.ok(
    reservation.host &&
      reservation.directory &&
      Number.isSafeInteger(reservation.started) &&
      reservation.started > 0 &&
      Number.isSafeInteger(reservation.pid) &&
      reservation.pid > 0,
    'Missing timing reservation'
  )
  const run = json<Run>(join(dir, 'session.json'))
  assert.deepEqual(run.probes, policy.probes, 'Probe blob mismatch: remeasure')
  assert.equal(run.mode, expected.mode, 'Wrong measurement mode')
  assert.equal(run.profile, expected.profile)
  assert.equal(
    run.apps.parent.commit,
    expected.base,
    'Evidence belongs to a different base revision'
  )
  assert.equal(
    run.apps.candidate?.commit,
    expected.candidate,
    'Evidence belongs to a different candidate revision'
  )
  const h = json<Hardware>(join(dir, 'hardware.json'))
  verifyHardware(h, run.profile)
  if (run.profile === 'low-end') {
    assert.deepEqual(
      json(join(dir, 'avd-removed.json')),
      { name: h.avd, removed: true },
      'Unreleased AVD'
    )
    const selection = json<{ name: string; serial: string }>(
      join(dir, 'device-selection.json')
    )
    assert.equal(selection.name, h.avd)
    assert.equal(selection.serial, h.serial)
  }
  for (const [role, app] of Object.entries(run.apps)) {
    assert.ok(role === 'parent' || role === 'candidate')
    assert.match(app.commit, /^[0-9a-f]{40}$/)
    for (const hash of [app.nativeSha256, app.tokensSha256])
      assert.match(hash, /^[0-9a-f]{64}$/)
    assert.deepEqual(
      apkIdentity(join(dir, role + '.apk')),
      { apkSha256: app.apkSha256, entryManifestSha256: app.entryManifestSha256 },
      'Retained APK differs from measured build'
    )
  }
  let index = 0,
    earliest = reservation.started
  const seen = new Set<string>()
  const raw = createHash('sha256')
  const result = await runProtocol(
    run.mode,
    {
      delay: async (ms) => {
        earliest += ms
      },
      capture: async (slot) => {
        const folder = roundPath(dir, ++index)
        const round = readRound(folder, run, h, reservation.host, slot, earliest, seen)
        assert.deepEqual(
          json(join(folder, 'result.json')),
          round,
          'Reported round differs from raw evidence'
        )
        earliest = round.end
        raw.update(JSON.stringify(round))
        return round
      },
    },
    approvalsFor(run, policy)
  )
  assert.ok(earliest <= end, 'Measurement outside reservation')
  assert.equal(
    readdirSync(dir).filter((p) => p.startsWith('round-')).length,
    index,
    'Unexpected extra rounds'
  )
  assert.deepEqual(
    json(join(dir, 'measurements.json')),
    result,
    'Reported verdict differs from replay'
  )
  return { run, h, result, rawSha256: raw.digest('hex') }
}
