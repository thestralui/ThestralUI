import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { json } from '../../scripts/native-timing/admission'
import { validateBrowser } from '../../scripts/native-timing/browser'
import {
  calibration,
  replay,
  protectReference,
  pending,
  verifyReleased,
  verifyBudget,
  verifySession,
  type Budget,
  type Session,
} from '../../scripts/native-timing/evidence'
import { journeys, metrics } from '../../scripts/native-timing/frames'
import { budgetPath } from '../../scripts/native-timing/identity'
import { validateReuse } from '../../scripts/native-timing/measure'
import type { Gate } from './run'

function baseBudget() {
  const base = process.env.NATIVE_TIMING_BUDGETS_BASE_REF || 'HEAD'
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
    ) as Budget
  }
}
export default {
  name: 'native-timing',
  description:
    'Validate native timing reference integrity, retained trials and quiet-host admission.',
  async run() {
    const root = process.cwd(),
      budget = json<Budget>(budgetPath)
    verifyBudget(budget, root)
    protectReference(budget, baseBudget())
    const violations =
      budget.reference === pending
        ? journeys.flatMap((j) =>
            metrics.map((k) => ({
              path: budgetPath,
              rule: 'pending-host-measurement',
              snippet: j + ' ' + k,
            }))
          )
        : []
    const notes: string[] = []
    const evidence = process.env.NATIVE_TIMING_BUDGETS_EVIDENCE_DIR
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
        notes.push(
          'Recomputed nine performance-budgets references from three admitted Chromium trials.'
        )
      } else {
        const reference =
          budget.reference === pending
            ? json<Budget>(join(dir, 'low-end-budget.json'))
            : budget
        if (budget.reference === pending) {
          assert.deepEqual(
            reference,
            calibration(replay(dir, budget.probes)),
            'Unverified proposed calibration'
          )
        }
        const expected = execFileSync('git', ['log', '-1', '--format=%H', 'HEAD', '--'], {
          encoding: 'utf8',
        }).trim()
        const session = json<Session>(join(dir, 'session.json'))
        assert.equal(
          session.apps.candidate.commit,
          expected,
          'Evidence belongs to a different candidate revision'
        )
        const parent = execFileSync(
          'git',
          [
            'log',
            '-1',
            '--format=%H',
            process.env.NATIVE_TIMING_BUDGETS_PARENT_REF || 'HEAD^1',
            '--',
          ],
          { encoding: 'utf8' }
        ).trim()
        assert.equal(
          session.apps.parent.commit,
          parent,
          'Evidence belongs to a different parent revision'
        )
        if (existsSync(join(dir, 'reuse.json'))) validateReuse(dir, reference)
        else verifySession(dir, reference)
        notes.push('Verified Android qualification for ' + expected)
      }
    } else if (!violations.length) {
      throw Error(
        'Supply current parent/candidate evidence in NATIVE_TIMING_BUDGETS_EVIDENCE_DIR'
      )
    }
    if (violations.length)
      notes.push(
        'Android reference and limits: ' +
          pending +
          '. Offline checks do not qualify a device.'
      )
    return { violations, notes }
  },
} satisfies Gate

if (import.meta.main) {
  assert.equal(process.argv[2], '--check-reference')
  const budget = json<Budget>(budgetPath)
  verifyBudget(budget, process.cwd())
  protectReference(budget, baseBudget())
}
