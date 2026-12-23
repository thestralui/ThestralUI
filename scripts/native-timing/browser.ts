import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  admitted,
  chargeWait,
  json,
  save,
  validateObservation,
  waitBudget,
  type Observation,
} from './admission'

type Trial = { system: Record<string, number | string>; metrics: Record<string, number> }
type Policy = {
  system: Trial['system'] | string
  budgets: Record<string, { allowance: number; baseline: number | string }>
}
export async function withPerformanceBudgets<T>(
  work: (budgets: {
    build: <R>(callback: (output: string) => Promise<R>) => Promise<R>
    measure: (output: string, count: number) => Promise<Trial[]>
    reference: (trials: Trial[], policy: Policy) => Policy
    assert: (trial: Trial, policy: Policy, base?: Policy) => void
    source: { commit: string; probes: Record<string, string> }
    policy: Policy
    base?: Policy
  }) => Promise<T>
) {
  const prev = process.cwd(),
    root = resolve(process.env.NATIVE_TIMING_BUDGETS_WEB_ROOT || prev)
  const path = 'code/comparisons/web-runtime-baseline.json'
  assert.ok(
    existsSync(join(root, path)),
    'The web performance baseline is required. Run from the integrated tree or set NATIVE_TIMING_BUDGETS_WEB_ROOT'
  )
  const module = (file: string) =>
    import(pathToFileURL(join(root, 'scripts/gates', file)).href)
  process.chdir(root)
  try {
    const gate = await module('web-runtime.gate.ts'),
      worker = await module('web-runtime-browser.ts')
    const basePolicy = (await module('web-budget-base.ts')).readBaseBudget(path)
    return await work({
      source: {
        commit: execFileSync('git', ['log', '-1', '--format=%H'], {
          encoding: 'utf8',
        }).trim(),
        probes: Object.fromEntries(
          [
            'web-runtime.gate.ts',
            'web-runtime-browser.ts',
            'fixtures/runtime/entry.tsx',
          ].map((path) => {
            const bytes = readFileSync(join(root, 'scripts/gates', path))
            return [
              path,
              createHash('sha1')
                .update('blob ' + bytes.length + '\0')
                .update(bytes)
                .digest('hex'),
            ]
          })
        ),
      },
      build: worker.withRuntimeBuild,
      measure: worker.measureTrials,
      reference: gate.runtimeReference,
      assert: gate.assertRuntimeBudgets,
      policy: gate.parseRuntimePolicy(json(join(root, path))),
      base: basePolicy === undefined ? undefined : gate.parseRuntimePolicy(basePolicy),
    })
  } finally {
    process.chdir(prev)
  }
}

type PerformanceBudgets = Parameters<Parameters<typeof withPerformanceBudgets>[0]>[0]
export function readBrowserTrials(dir: string) {
  assert.deepEqual(
    readdirSync(dir)
      .filter((p) => /^browser-\d+$/.test(p))
      .sort(),
    ['browser-1', 'browser-2', 'browser-3'],
    'Expected exactly three browser trial directories'
  )
  const trials: Trial[] = [],
    wait = waitBudget()
  const owner = json<{ host: string; started: number }>(join(dir, 'reservation.json'))
  let prev = owner.started
  for (let i = 1; i <= 3; i++) {
    const folder = join(dir, 'browser-' + i)
    const { trial, start, end, index } = json<{
      trial: Trial
      start: number
      end: number
      index: number
    }>(join(folder, 'trial.json'))
    assert.equal(index, i)
    assert.ok(prev <= start, 'Browser trials overlap')
    prev = end
    const o = json<Observation>(join(folder, 'admission.json'))
    assert.equal(o.host, owner.host)
    validateObservation(o, start, end)
    chargeWait(wait, o.wait[o.wait.length - 1].at - o.wait[0].at)
    trials.push(trial)
  }
  return trials
}
function browserReference(dir: string, budgets: PerformanceBudgets) {
  assert.deepEqual(
    json(join(dir, 'browser-source.json')),
    budgets.source,
    'Evidence belongs to another performance-budgets source'
  )
  const trials = readBrowserTrials(dir)
  for (const trial of trials) budgets.assert(trial, budgets.policy, budgets.base)
  const reference = budgets.reference(trials, budgets.policy)
  for (const policy of [budgets.policy, budgets.base]) {
    if (!policy) continue
    for (const [key, row] of Object.entries(policy.budgets)) {
      if (typeof row.baseline === 'number')
        assert.ok(
          Number(reference.budgets[key].baseline) <= row.baseline,
          'Raised performance-budgets reference ' + key
        )
    }
  }
  for (const trial of trials) budgets.assert(trial, reference)
  return reference
}
export async function validateBrowser(dir: string) {
  assert.ok(
    !existsSync(join(dir, 'final-budget-failure.json')),
    'Failed browser evidence'
  )
  await withPerformanceBudgets(async (budgets) => {
    assert.deepEqual(
      json(join(dir, 'web-runtime-baseline.json')),
      browserReference(dir, budgets),
      'Reported browser median differs from performance-budgets trials'
    )
  })
}
export async function measureBrowser(dir: string) {
  await withPerformanceBudgets(async (budgets) =>
    budgets.build(async (output) => {
      const wait = waitBudget()
      save(join(dir, 'browser-source.json'), budgets.source)
      for (let index = 1; index <= 3; index++) {
        const folder = join(dir, 'browser-' + index)
        mkdirSync(folder)
        await admitted(
          folder,
          async () => {
            const start = Date.now(),
              [trial] = await budgets.measure(output, 1)
            save(join(folder, 'trial.json'), { index, start, end: Date.now(), trial })
          },
          wait
        )
      }
      save(join(dir, 'web-runtime-baseline.json'), browserReference(dir, budgets))
    })
  )
  await validateBrowser(dir)
}
