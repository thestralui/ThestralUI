import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { json } from './admission'
import { timing } from './config'
import type { App } from './evidence'
import { deriveLimits, journeys, metrics, type Limits, type Trial } from './frames'
import { probeBlobs } from './identity'
import type { CounterApproval } from './protocol'
import { medians } from './statistics'

export type Profile = 'low-end' | 'physical-low-end'
export type Calibration = {
  source: App
  rawSha256: string
  fingerprint: string
  trials: Trial[]
}
export type Policy = {
  probes: Record<string, string>
  counterApprovals: CounterApproval[]
  physical?: { reference: Calibration; limits: Limits }
  reference: Calibration | null
  limits: Limits | null
  reason?: string
}

export function verifyPolicy(policy: Policy, root: string, previous?: Policy) {
  const profiles = join(root, 'code/test-app/e2e/android-profiles.json')
  if (existsSync(profiles))
    assert.deepEqual(
      json<{ id: string }[]>(profiles).filter((p) => p.id === 'low-end'),
      [json(join(root, 'code/test-app/perf/low-end-profile.json'))],
      'native-timing-budgets low-end profile differs from native-cross-platform'
    )
  assert.deepEqual(policy.probes, probeBlobs(root), 'Probe blob mismatch: remeasure')
  assert.ok(Array.isArray(policy.counterApprovals), 'Missing counter approval ledger')
  for (const approval of policy.counterApprovals) {
    assert.equal(approval.owner, 'thestral-ui')
    assert.match(approval.base, /^[0-9a-f]{40}$/)
    assert.match(approval.candidate, /^[0-9a-f]{40}$/)
    assert.ok(
      ['commitsPerPress', 'layoutsPerPress'].includes(approval.counter) &&
        Number.isSafeInteger(approval.before) &&
        approval.before >= 0 &&
        Number.isSafeInteger(approval.after) &&
        approval.after > approval.before &&
        typeof approval.reason === 'string' &&
        approval.reason.trim().length > 10,
      'Expected an exact approved counter increase with a reason'
    )
  }
  if (previous?.physical) assert.ok(policy.physical, 'Removed phone calibration')
  if (policy.physical) {
    assert.ok(policy.physical.reference && policy.physical.limits)
    verifyReference(
      policy.physical.reference,
      policy.physical.limits,
      previous?.physical && { ...previous, ...previous.physical, physical: undefined },
      policy.probes
    )
  }
  verifyReference(policy.reference, policy.limits, previous, policy.probes)
  if (!policy.reference)
    assert.ok(policy.reason?.trim(), 'Explain why nightly measurement is unavailable')
}

export function limitsFor(policy: Policy, profile: Profile, fingerprint: string) {
  const calibration = profile === 'physical-low-end' ? policy.physical : policy
  return calibration?.reference?.fingerprint === fingerprint ? calibration.limits : null
}

function verifyReference(
  reference: Calibration | null,
  limits: Limits | null,
  previous: Policy | undefined,
  probes: Policy['probes']
) {
  if (previous?.limits && typeof previous.limits === 'object') {
    assert.ok(limits && reference, 'Removed measured native reference')
    for (const j of journeys)
      for (const k of metrics)
        assert.ok(
          limits[j][k] <= previous.limits[j][k],
          'Raised native timing limit ' + j + ' ' + k
        )
    if (Object.entries(previous.probes).some(([path, sha]) => probes[path] !== sha))
      assert.notEqual(
        reference.rawSha256,
        previous.reference?.rawSha256,
        'Probe changed without fresh raw reference trials'
      )
  }
  if (!reference) {
    assert.equal(reference, null)
    assert.equal(limits, null)
    return
  }
  assert.match(reference.source.commit, /^[0-9a-f]{40}$/)
  for (const value of [
    reference.source.apkSha256,
    reference.source.entryManifestSha256,
    reference.source.nativeSha256,
    reference.source.tokensSha256,
  ])
    assert.match(value, /^[0-9a-f]{64}$/)
  assert.match(reference.rawSha256, /^[0-9a-f]{64}$/)
  assert.ok(
    reference.fingerprint && reference.trials.length >= timing.nightlyRounds,
    'Nightly calibration needs at least 20 rounds'
  )
  for (const trial of reference.trials)
    for (const j of journeys) {
      assert.ok(Number.isSafeInteger(trial[j].frames) && trial[j].frames >= 15)
      assert.ok(
        Number.isSafeInteger(trial[j].inputs) &&
          (j === 'press' ? trial[j].inputs === 12 : trial[j].inputs >= 5)
      )
    }
  assert.deepEqual(
    limits,
    deriveLimits(medians(reference.trials)),
    'Nightly limits must be derived from measured medians'
  )
}

export function breaches(median: Limits, limits: Limits) {
  return journeys.flatMap((j) =>
    metrics.flatMap((k) =>
      median[j][k] > limits[j][k]
        ? [{ journey: j, metric: k, observed: median[j][k], limit: limits[j][k] }]
        : []
    )
  )
}

export type History = {
  at: string
  profile: Profile
  fingerprint: string
  commit: string
  median: Limits
  verdict: 'PASS' | 'FAIL' | 'uncalibrated'
  breaches: ReturnType<typeof breaches>
  evidence: string
}

export function appendHistory(path: string, entry: History) {
  const rows: History[] = existsSync(path)
    ? readFileSync(path, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : []
  appendFileSync(path, JSON.stringify(entry) + '\n')
  const matching = rows.filter(
    (row) => row.profile === entry.profile && row.fingerprint === entry.fingerprint
  )
  const lastGood = matching.findLastIndex((r) => r.verdict === 'PASS')
  if (entry.verdict !== 'FAIL' || lastGood < 0) return
  return {
    good: matching[lastGood].commit,
    bad:
      matching.slice(lastGood + 1).find((r) => r.verdict === 'FAIL')?.commit ??
      entry.commit,
  }
}

export function revisionRange(good: string, bad: string) {
  for (const sha of [good, bad]) assert.match(sha, /^[a-f0-9]{40}$/)
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim()
  // On merge-heavy main, locate the first bad mainline integration.
  const revisions = git('rev-list', '--first-parent', '--reverse', good + '..' + bad)
    .split('\n')
    .filter(Boolean)
  assert.ok(
    revisions.length && git('rev-parse', revisions[0] + '^1') === good,
    'Last good is not an earlier mainline revision'
  )
  return [good, ...revisions]
}

export async function bisect(
  revisions: string[],
  test: (good: string, candidate: string) => Promise<'PASS' | 'FAIL' | 'blocked-by-noise'>
) {
  assert.ok(revisions.length >= 2, 'Missing bisection endpoints')
  const steps = []
  let lo = 0,
    hi = revisions.length - 1
  // Confirm even the absolute breach by A/B before attributing a commit.
  for (let mid = hi; ; mid = Math.floor((lo + hi) / 2)) {
    const verdict = await test(revisions[0], revisions[mid])
    steps.push({ commit: revisions[mid], verdict })
    if (verdict === 'blocked-by-noise' || (mid === hi && verdict === 'PASS'))
      return { steps, status: verdict === 'PASS' ? 'not-reproduced' : verdict }
    if (verdict === 'FAIL') hi = mid
    else lo = mid
    if (hi - lo === 1) return { steps, status: 'isolated', firstBad: revisions[hi] }
  }
}
