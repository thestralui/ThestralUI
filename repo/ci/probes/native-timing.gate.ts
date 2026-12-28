import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { json } from '../../../tests/perf/native-timing/admission'
import { validateBrowser } from '../../../tests/perf/native-timing/browser'
import {
  calibration,
  pending,
  replay,
  verifyReleased,
  type Budget,
  type Session,
} from '../../../tests/perf/native-timing/evidence'
import { journeys, metrics } from '../../../tests/perf/native-timing/frames'
import { budgetPath } from '../../../tests/perf/native-timing/identity'
import { head, mergeBase, validateReuse } from '../../../tests/perf/native-timing/measure'
import { verifyPolicy, type Policy } from '../../../tests/perf/native-timing/nightly'
import { comparisonReport } from '../../../tests/perf/native-timing/protocol'
import { verifyRun } from '../../../tests/perf/native-timing/relative'
import type { Gate } from './run'

function baseBudget() {
  const base =
    process.env.NATIVE_TIMING_BUDGETS_BASE_REF ||
    (existsSync('.git') ? mergeBase() : 'HEAD')
  if (
    base === 'HEAD^1' &&
    execFileSync('git', ['log', '-1', '--format=%P', 'HEAD'], {
      encoding: 'utf8',
    }).trim() === ''
  )
    return
  const tree = spawnSync(
    'git',
    ['ls-tree', '-r', '--name-only', base, '--', 'code', 'tests/perf/android-timing'],
    {
      encoding: 'utf8',
    }
  )
  if (
    !process.env.NATIVE_TIMING_BUDGETS_BASE_REF &&
    /not a git repository/.test(tree.stderr)
  )
    return
  if (tree.status !== 0) throw Error(tree.stderr)
  const paths = tree.stdout
    .split('\n')
    .filter((path) => path.endsWith('/perf/low-end-budget.json') || path === budgetPath)
  assert(paths.length <= 1, 'Ambiguous native timing reference')
  if (paths[0]) {
    return JSON.parse(
      execFileSync('git', ['show', base + ':' + paths[0]], { encoding: 'utf8' })
    ) as Policy
  }
}

function checkPolicy() {
  const budget = json<Policy>(budgetPath)
  verifyPolicy(budget, process.cwd(), baseBudget())
  return budget
}

export default {
  name: 'native-timing',
  description:
    'Check interleaved Android rounds, deterministic work and nightly budget integrity.',
  async run() {
    const policy = checkPolicy()
    const budget = { ...policy, reference: policy.reference ?? pending }
    const violations = policy.reference
      ? []
      : journeys.flatMap((j) =>
          metrics.map((k) => ({
            path: budgetPath,
            rule: 'pending-host-measurement',
            snippet: j + ' ' + k,
            message: budget.reason,
          }))
        )
    const notes: string[] = []
    if (violations.length) notes.push('Nightly calibration outstanding. ' + budget.reason)
    let evidence = process.env.NATIVE_TIMING_BUDGETS_EVIDENCE_DIR
    if (!evidence && existsSync('.git')) {
      evidence = resolve(
        process.env.NATIVE_TIMING_HOME || '.thestralui/native-timing',
        'pr-' + Date.now()
      )
      const measurement = spawnSync(
        process.execPath,
        ['tests/perf/native-timing/measure.ts', 'pr', evidence],
        { stdio: 'inherit' }
      )
      if (measurement.error) throw measurement.error
      // Exit 1 can be a real regression. Replay it so the gate names the
      // scenario, interaction and counter even when the worker exits nonzero.
      if (
        measurement.status !== 0 &&
        !(measurement.status === 1 && existsSync(join(evidence, 'measurements.json')))
      )
        throw Error('Android measurement failed. Evidence in ' + evidence)
    }
    if (evidence) {
      const dir = resolve(evidence)
      verifyReleased(dir)
      if (existsSync(join(dir, 'browser-1'))) {
        assert.equal(
          budget.reference,
          pending,
          'Current Android qualification requires a native evidence directory'
        )
        await validateBrowser(dir)
        throw Error('Browser evidence cannot qualify a native pull request')
      } else {
        if (budget.reference === pending) {
          // Audit any proposed historical reference, but never substitute it
          // for the reviewed 20-round nightly calibration.
          const reference = json<Budget>(join(dir, 'low-end-budget.json'))
          assert.deepEqual(
            reference,
            calibration(replay(dir, budget.probes)),
            'Unverified proposed calibration'
          )
          if (existsSync(join(dir, 'reuse.json'))) validateReuse(dir, reference)
          throw Error('A proposed calibration cannot qualify a native pull request')
        }
        const expected = head(),
          parent = mergeBase()
        const session = json<Session>(join(dir, 'session.json'))
        assert.ok(session.apps.candidate, 'Missing candidate')
        assert.equal(
          session.apps.candidate.commit,
          expected,
          'Evidence belongs to a different candidate revision'
        )
        assert.equal(
          session.apps.parent.commit,
          parent,
          'Evidence belongs to a different parent revision'
        )
        const { result } = await verifyRun(dir, policy, {
          mode: 'pr',
          base: parent,
          candidate: expected,
          profile: 'low-end',
        })
        const report = comparisonReport(result)
        if (result.verdict !== 'PASS') throw Error(report.join('\n'))
        notes.push(
          'Verified Android qualification for ' + expected + ' against ' + parent,
          ...report
        )
      }
    } else {
      notes.push('Source export only. No Android measurement was qualified.')
    }
    return { violations, notes }
  },
} satisfies Gate

if (import.meta.main) {
  assert.equal(process.argv[2], '--check-reference')
  const budget = checkPolicy()
  const dir = process.argv[3]
  if (dir) {
    assert.ok(budget.reference, 'Missing measured nightly reference')
    const { h, run, result, rawSha256 } = await verifyRun(resolve(dir), budget, {
      mode: 'nightly',
      profile: 'low-end',
      base: budget.reference.source.commit,
    })
    assert.ok(result.verdict === 'measured' && 'trials' in result)
    assert.deepEqual(
      budget.reference,
      {
        source: run.apps.parent,
        fingerprint: h.fingerprint,
        rawSha256,
        trials: result.trials,
      },
      'Nightly calibration differs from retained evidence'
    )
  }
}
