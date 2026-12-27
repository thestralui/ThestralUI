import { expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deriveLimits, journeys, metrics } from './frames'
import { probeBlobs } from './identity'
import {
  appendHistory,
  bisect,
  breaches,
  limitsFor,
  verifyPolicy,
  type History,
  type Policy,
} from './nightly'
import { approvalsFor, type Run } from './relative'
import { medians } from './statistics'

const metric = {
  p95FrameMs: 20,
  p95InputToCommitMs: 40,
  deadlineMissFraction: 0.02,
  frames: 80,
  inputs: 12,
}
const trial = { press: metric, scroll: metric }
const median = medians([trial])
const app = {
  commit: 'a'.repeat(40),
  apkSha256: 'b'.repeat(64),
  entryManifestSha256: 'c'.repeat(64),
  nativeSha256: 'd'.repeat(64),
  tokensSha256: 'e'.repeat(64),
}
function calibration(): Policy {
  return {
    probes: probeBlobs(process.cwd()),
    counterApprovals: [],
    reference: {
      source: app,
      rawSha256: 'f'.repeat(64),
      fingerprint: 'hardware',
      trials: Array(20).fill(trial),
    },
    limits: deriveLimits(median),
  }
}
test('nightly verifies calibrated medians, every loose limit and probe identity', () => {
  const root = process.cwd()
  const b = calibration()
  verifyPolicy(b, root)
  expect(limitsFor(b, 'low-end', 'hardware')).toEqual(b.limits)
  expect(limitsFor(b, 'low-end', 'other')).toBeNull()
  expect(limitsFor(b, 'physical-low-end', 'hardware')).toBeNull()
  const phone = {
    ...b,
    physical: { reference: { ...b.reference!, fingerprint: 'phone' }, limits: b.limits! },
  }
  verifyPolicy(phone, root)
  expect(limitsFor(phone, 'physical-low-end', 'phone')).toEqual(b.limits)
  expect(() => verifyPolicy(b, root, phone)).toThrow(/Removed phone/)
  expect(b.limits!.press).toEqual({
    p95FrameMs: 25,
    p95InputToCommitMs: 50,
    deadlineMissFraction: 0.05,
  })
  expect(breaches(b.limits!, b.limits!)).toEqual([])
  for (const j of journeys)
    for (const k of metrics) {
      const raised = structuredClone(b.limits!)
      raised[j][k] += 0.01
      expect(breaches(raised, b.limits!)).toEqual([
        { journey: j, metric: k, observed: raised[j][k], limit: b.limits![j][k] },
      ])
      expect(() => verifyPolicy({ ...b, limits: raised }, root)).toThrow(/derived/)
      expect(() => verifyPolicy({ ...b, limits: raised }, root, b)).toThrow(/Raised/)
    }
  expect(() => verifyPolicy({ ...b, reference: null, limits: null }, root, b)).toThrow(
    /Removed/
  )
  expect(() => verifyPolicy(b, root, { ...b, probes: { old: 'bad' } })).toThrow(
    /fresh raw/
  )
  expect(() => verifyPolicy({ ...b, probes: {} }, root)).toThrow(/Probe blob/)
  b.reference!.trials.pop()
  expect(() => verifyPolicy(b, root)).toThrow(/20 rounds/)
})

test('counter approval applies only to the exact reviewed revision pair and never to a canary', () => {
  const b = calibration()
  const run: Run = {
    profile: 'low-end',
    mode: 'pr',
    apps: { parent: app, candidate: { ...app, commit: 'b'.repeat(40) } },
    probes: b.probes,
  }
  const review = {
    counter: 'layoutsPerPress',
    base: app.commit,
    candidate: run.apps.candidate!.commit,
    before: 1,
    after: 2,
    owner: 'thestral-ui',
    reason: 'Approved layout of an additional accessible label',
  } as const
  b.counterApprovals = [review]
  verifyPolicy(b, process.cwd())
  expect(approvalsFor(run, b)).toEqual([review])
  expect(approvalsFor({ ...run, mode: 'canary' }, b)).toEqual([])
  expect(approvalsFor({ ...run, apps: { parent: app, candidate: app } }, b)).toEqual([])
  expect(() =>
    verifyPolicy({ ...b, counterApprovals: [{ ...review, reason: ' ' }] }, process.cwd())
  ).toThrow(/approved/)
})

test('append-only history uses matching hardware and brackets the first breach after the last good run', () => {
  const dir = mkdtempSync(join(tmpdir(), 'timing-history-'))
  try {
    const file = join(dir, 'nightly.jsonl')
    const entry: History = {
      at: new Date().toISOString(),
      profile: 'low-end',
      fingerprint: 'build',
      commit: 'a',
      median,
      verdict: 'PASS',
      breaches: [],
      evidence: dir,
    }
    expect(appendHistory(file, entry)).toBeUndefined()
    expect(
      appendHistory(file, {
        ...entry,
        commit: 'b',
        profile: 'physical-low-end',
        verdict: 'FAIL',
      })
    ).toBeUndefined()
    expect(
      appendHistory(file, {
        ...entry,
        commit: 'c',
        fingerprint: 'another',
        verdict: 'FAIL',
      })
    ).toBeUndefined()
    for (const commit of ['d', 'e'])
      expect(appendHistory(file, { ...entry, commit, verdict: 'FAIL' })).toEqual({
        good: 'a',
        bad: 'd',
      })
    expect(readFileSync(file, 'utf8').trim().split('\n')).toHaveLength(5)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('bisect confirms a breach and never treats noisy or unreproduced results as a culprit', async () => {
  const commits = ['good', 'one', 'two', 'three', 'four', 'bad']
  const diagnosis = await bisect(commits, async (good, rev) => {
    expect(good).toBe('good')
    return commits.indexOf(rev) >= 3 ? 'FAIL' : 'PASS'
  })
  expect(diagnosis.firstBad).toBe('three')
  expect(diagnosis.steps[0].commit).toBe('bad')
  expect((await bisect(commits, async () => 'PASS')).status).toBe('not-reproduced')
  const blocked = await bisect(commits, async (_, rev) =>
    rev === 'bad' ? 'FAIL' : 'blocked-by-noise'
  )
  expect(blocked.status).toBe('blocked-by-noise')
  expect(blocked.firstBad).toBeUndefined()
})
