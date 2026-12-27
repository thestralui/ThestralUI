import assert from 'node:assert/strict'
import { timing } from './config'
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { json, reserved, save } from './admission'
import { measureBrowser } from './browser'
import { buildRevision } from './build'
import { collect } from './collect'
import type { App } from './evidence'
import { deriveLimits } from './frames'
import { budgetPath } from './identity'
import {
  appendHistory,
  bisect,
  breaches,
  limitsFor,
  revisionRange,
  verifyPolicy,
  type History,
  type Policy,
} from './nightly'
import type { Mode } from './protocol'
import { verifyRun, type Run } from './relative'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
export const mergeBase = () => git('merge-base', 'origin/main', 'HEAD')
export const head = () => git('rev-parse', 'HEAD')

function revisions(mode: Mode) {
  if (mode === 'nightly') return { base: git('rev-parse', 'origin/main') }
  const base = mergeBase()
  return mode === 'aa' ? { base } : { base, candidate: head() }
}

function startWorker() {
  const worker = spawn(process.execPath, process.argv.slice(1), {
    detached: true,
    stdio: 'inherit',
    env: { ...process.env, NATIVE_TIMING_BUDGETS_LEADER: '1' },
  })
  // Let the worker shut down its verified emulator via adb before removing the AVD.
  const interrupt = () => worker.kill('SIGINT')
  const terminate = () => worker.kill('SIGTERM')
  process.on('SIGINT', interrupt)
  process.on('SIGTERM', terminate)
  worker.once('error', (error) => {
    throw error
  })
  worker.once('close', (code) => process.exit(code ?? 1))
}

async function main() {
  const { positionals, values } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: { serial: { type: 'string' }, history: { type: 'string' } },
  })
  const [command, folder, ...extra] = positionals
  assert.ok(
    ['low-end', 'pr', 'aa', 'canary', 'nightly', 'suite', 'browser'].includes(command) &&
      !extra.length &&
      (!values.serial || command === 'nightly'),
    'Usage: bun scripts/native-timing/measure.ts <pr|aa|canary|nightly|suite|browser> [new-directory] [--serial USB_SERIAL] [--history file]'
  )
  const home = resolve(process.env.NATIVE_TIMING_HOME || '.thestralui/native-timing')
  const root = resolve(folder || join(home, command + '-' + Date.now()))
  mkdirSync(dirname(root), { recursive: true })
  if (command === 'browser') {
    await reserved(root, () => measureBrowser(root))
    return
  }
  const policy = json<Policy>(budgetPath)
  verifyPolicy(policy, process.cwd(), jsonBase())
  const profile = values.serial ? 'physical-low-end' : 'low-end'
  // Only share immutable artifacts built in this invocation. Each measurement
  // owns its reservation and boots a fresh device, even in the validation suite.
  const builds = new Map<string, { app: App; apk: string }>()
  function build(commit: string, apk: string, canary = false) {
    const key = commit + (canary ? '-slow' : '')
    const prior = builds.get(key)
    if (prior) {
      cpSync(prior.apk, apk)
      return prior.app
    }
    const app = buildRevision(commit, apk, canary)
    builds.set(key, { app, apk })
    return app
  }
  let detectedSlowPress = false
  async function measure(
    mode: Mode,
    dir: string,
    refs = revisions(mode)
  ): Promise<'PASS' | 'FAIL' | 'blocked-by-noise' | 'uncalibrated'> {
    await reserved(dir, async () => {
      const run: Run = {
        mode,
        profile,
        probes: policy.probes,
        apps: {
          parent: build(refs.base, join(dir, 'parent.apk')),
          ...(refs.candidate && {
            candidate: build(
              refs.candidate,
              join(dir, 'candidate.apk'),
              mode === 'canary'
            ),
          }),
        },
      }
      await collect(dir, run, policy, values.serial)
    })
    const replay = await verifyRun(dir, policy, { mode, profile, ...refs })
    const { result } = replay
    console.log(mode, result.verdict, dir)
    if (mode === 'canary') {
      detectedSlowPress =
        result.looks
          .at(-1)
          ?.metrics.some(
            (m) =>
              m.journey === 'press' &&
              m.metric === 'p95InputToCommitMs' &&
              m.verdict === 'FAIL'
          ) ?? false
      save(join(dir, 'canary.json'), {
        injectedUs: timing.canaryDelayUs,
        detectedSlowPress,
      })
      console.log('Canary press latency detected', detectedSlowPress)
    }
    if (result.verdict === 'measured' && 'median' in result) {
      const history = resolve(values.history || join(home, 'nightly.jsonl'))
      mkdirSync(dirname(history), { recursive: true })
      const limits = limitsFor(policy, profile, replay.h.fingerprint)
      const failures = limits ? breaches(result.median, limits) : []
      const entry: History = {
        at: new Date().toISOString(),
        profile,
        fingerprint: replay.h.fingerprint,
        commit: refs.base,
        median: result.median,
        verdict: !limits ? 'uncalibrated' : failures.length ? 'FAIL' : 'PASS',
        breaches: failures,
        evidence: dir,
      }
      save(join(dir, 'nightly.json'), entry)
      console.log(JSON.stringify(entry))
      const range = appendHistory(history, entry)
      const reference = {
        source: replay.run.apps.parent,
        fingerprint: replay.h.fingerprint,
        rawSha256: replay.rawSha256,
        trials: result.trials,
      }
      const calibration = { reference, limits: deriveLimits(result.median) }
      save(
        join(dir, 'proposed-budget.json'),
        profile === 'low-end'
          ? { ...policy, reason: undefined, ...calibration }
          : { ...policy, physical: calibration }
      )
      if (failures.length) {
        const diagnosis =
          range && range.good !== range.bad
            ? await bisect(
                revisionRange(range.good, range.bad),
                async (base, candidate) => {
                  const verdict = await measure(
                    'bisect',
                    join(dir, 'bisect-' + candidate),
                    { base, candidate }
                  )
                  assert.ok(
                    verdict === 'PASS' ||
                      verdict === 'FAIL' ||
                      verdict === 'blocked-by-noise'
                  )
                  return verdict
                }
              )
            : { status: 'no-distinct-last-good' }
        save(join(dir, 'bisect.json'), diagnosis)
        console.log('Bisection', JSON.stringify(diagnosis))
      }
      return entry.verdict
    }
    if (result.verdict === 'measured') throw Error('Missing nightly medians')
    return result.verdict
  }
  if (command === 'suite') {
    mkdirSync(root)
    const results: Record<string, string> = {}
    for (const mode of ['aa', 'canary', 'pr', 'nightly'] as const) {
      results[mode] = await measure(mode, join(root, mode))
      save(join(root, 'suite.json'), results)
    }
    if (
      !detectedSlowPress ||
      results.canary !== 'FAIL' ||
      results.aa === 'FAIL' ||
      results.pr !== 'PASS' ||
      results.nightly !== 'PASS'
    )
      process.exitCode = 1
  } else {
    const verdict = await measure(command === 'low-end' ? 'pr' : (command as Mode), root)
    process.exitCode = verdict === 'PASS' ? 0 : verdict === 'blocked-by-noise' ? 2 : 1
  }
}

export function jsonBase(): Policy {
  return JSON.parse(git('show', mergeBase() + ':' + budgetPath))
}

if (import.meta.main) {
  if (process.env.NATIVE_TIMING_BUDGETS_LEADER !== '1') startWorker()
  else await main()
}
