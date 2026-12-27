import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { json } from '../../scripts/native-timing/admission'
import { validateBrowser } from '../../scripts/native-timing/browser'
import { verifyReleased } from '../../scripts/native-timing/evidence'
import { journeys, metrics } from '../../scripts/native-timing/frames'
import { budgetPath } from '../../scripts/native-timing/identity'
import { head, mergeBase } from '../../scripts/native-timing/measure'
import { verifyPolicy, type Policy } from '../../scripts/native-timing/nightly'
import { verifyRun } from '../../scripts/native-timing/relative'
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
  const tree = spawnSync('git', ['ls-tree', '-r', '--name-only', base, '--', 'code'], {
    encoding: 'utf8',
  })
  if (
    !process.env.NATIVE_TIMING_BUDGETS_BASE_REF &&
    /not a git repository/.test(tree.stderr)
  )
    return
  if (tree.status !== 0) throw Error(tree.stderr)
  const paths = tree.stdout
    .split('\n')
    .filter((path) => path.endsWith('/perf/low-end-budget.json'))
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
    const budget = checkPolicy()
    const violations = budget.reference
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
    const evidence = process.env.NATIVE_TIMING_BUDGETS_EVIDENCE_DIR
    if (!evidence && !existsSync('.git')) {
      notes.push('Source export only. No Android measurement was qualified.')
      return { violations, notes }
    }
    const dir = resolve(
      evidence ||
        join(
          process.env.NATIVE_TIMING_HOME || '.thestralui/native-timing',
          'pr-' + Date.now()
        )
    )
    if (!evidence) {
      const measurement = spawnSync(
        process.execPath,
        ['scripts/native-timing/measure.ts', 'pr', dir],
        { stdio: 'inherit' }
      )
      if (measurement.error) throw measurement.error
      if (measurement.status === 2) throw Error('blocked-by-noise. Evidence in ' + dir)
      if (measurement.status !== 0)
        throw Error('Android measurement failed. Evidence in ' + dir)
    }
    if (existsSync(join(dir, 'browser-1'))) {
      verifyReleased(dir)
      await validateBrowser(dir)
      notes.push(
        'Recomputed nine performance-budgets references from three admitted Chromium trials.'
      )
      throw Error('Browser evidence cannot qualify a native pull request')
    }
    const expected = head(),
      parent = mergeBase()
    const { result, run: session } = await verifyRun(dir, budget, {
      mode: 'pr',
      base: parent,
      candidate: expected,
      profile: 'low-end',
    })
    assert.equal(
      session.apps.candidate!.commit,
      expected,
      'Evidence belongs to a different candidate revision'
    )
    assert.equal(
      session.apps.parent.commit,
      parent,
      'Evidence belongs to a different parent revision'
    )
    if (result.verdict !== 'PASS')
      throw Error(result.verdict + ' ' + JSON.stringify(result.looks.at(-1)))
    notes.push('Verified Android qualification for ' + expected + ' against ' + parent)
    notes.push(JSON.stringify(result.looks.at(-1)))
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
