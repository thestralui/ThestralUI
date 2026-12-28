import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { hostname } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { json, reserved, save } from './admission'
import { measureBrowser } from './browser'
import { appId, buildRevision } from './build'
import { captureTrial, type TrialRecord } from './android'
import { withDevice, type Device } from './device'
import { pending, roles, reuse, type App, type Budget, type Session } from './evidence'
import { observeRound } from './noise'
import { deriveLimits } from './frames'
import { apkIdentity, budgetPath } from './identity'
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
import { comparisonReport, provesCanary, runProtocol, type Mode } from './protocol'
import { verifyRun, readRound, roleFor, roundPath, type Run } from './relative'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
export const mergeBase = () => git('merge-base', 'origin/main', 'HEAD')
export const head = () => git('rev-parse', 'HEAD')

function revisions(mode: Mode, mergedTip: boolean): { base: string; candidate?: string } {
  if (mode === 'nightly')
    return { base: mergedTip ? head() : git('rev-parse', 'origin/main') }
  const base = mergeBase()
  // Isolate the injection from any other changes in HEAD.
  if (mode === 'canary') return { base, candidate: base }
  return mode === 'aa' ? { base } : { base, candidate: head() }
}

// Historical receipts can still be audited, but cannot be used for new runs.
export function validateReuse(dir: string, b: Budget) {
  assert.ok(!existsSync(join(dir, 'final-budget-failure.json')), 'Failed evidence')
  const { apps, profile, probes } = json<Session>(join(dir, 'session.json'))
  assert.equal(profile, 'low-end')
  assert.deepEqual(probes, b.probes)
  for (const role of roles) {
    const actual = apkIdentity(join(dir, role + '.apk'))
    assert.equal(actual.apkSha256, apps[role].apkSha256)
    assert.equal(actual.entryManifestSha256, apps[role].entryManifestSha256)
  }
  assert.deepEqual(json(join(dir, 'reuse.json')), {
    sourceCommit: apps.parent.commit,
    summary: reuse(join(dir, 'source'), b, apps.parent, apps.candidate),
  })
}

function requireFresh(b: Budget | Policy, recalibrate: boolean) {
  assert.ok(
    recalibrate || b.reference !== pending,
    'Use --recalibrate for the initial pending reference'
  )
  assert.ok(recalibrate || b.reference, 'Missing measured nightly reference')
  if (process.env.NATIVE_TIMING_BUDGETS_REUSE_FROM) {
    assert.ok(!recalibrate, 'Calibration requires fresh trials')
    throw Error('Current comparisons require fresh trials')
  }
}

function requireDistinct(apps: Session['apps']) {
  assert.notEqual(
    apps.parent.commit,
    apps.candidate.commit,
    'Expected distinct revisions'
  )
}

function verifyInstall(
  device: Device,
  dir: string,
  role: keyof Run['apps'],
  apps: Run['apps']
) {
  assert.equal(device('shell', 'pm', 'clear', appId), 'Success')
  const location = device('shell', 'pm', 'path', appId).match(
    /^package:(\/[^\n]+\/base\.apk)$/
  )?.[1]
  assert.ok(location, 'Expected one installed APK')
  const pulled = join(dir, 'installed.apk')
  device('pull', location, pulled)
  const installed = apkIdentity(pulled)
  rmSync(pulled)
  assert.ok(apps[role])
  assert.equal(
    installed.apkSha256,
    apps[role].apkSha256,
    'Installed APK differs from built bytes'
  )
  return installed
}

function uninstallOwned(device: Device) {
  if (
    device('shell', 'pm', 'list', 'packages', appId)
      .split(/\r?\n/)
      .includes('package:' + appId)
  ) {
    assert.equal(device('uninstall', appId), 'Success')
  }
}

export async function collect(dir: string, run: Run, serial?: string) {
  save(join(dir, 'session.json'), run)
  await withDevice(
    dir,
    async (device, h, pid) => {
      const installed = () =>
        device('shell', 'pm', 'list', 'packages', appId)
          .split(/\r?\n/)
          .includes('package:' + appId)
      assert.ok(!installed(), 'Refusing to replace an existing application')
      let installedHash: string | undefined
      let index = 0
      const seen = new Set<string>()
      try {
        const result = await runProtocol(run.mode, {
          report: (event) => console.log(JSON.stringify(event)),
          delay: async (ms) => {
            console.log('Waiting', ms, 'ms before retry')
            await sleep(ms)
          },
          capture: async (slot) => {
            const folder = roundPath(dir, ++index)
            mkdirSync(folder)
            save(join(folder, 'slot.json'), slot)
            try {
              const role = roleFor(slot)
              const app = run.apps[role]
              assert.ok(app)
              if (app.apkSha256 !== installedHash) {
                if (installedHash) uninstallOwned(device)
                assert.match(device('install', join(dir, role + '.apk')), /Success/)
                installedHash = app.apkSha256
              }
              const verified = verifyInstall(device, dir, role, run.apps)
              const record: TrialRecord = {
                role,
                index: slot.index,
                serial: h.serial,
                bootId: h.bootId,
                installedSha256: verified.apkSha256,
                start: 0,
                end: 0,
                scales: [],
                steps: [],
              }
              await observeRound(folder, pid, () =>
                captureTrial(device, h, folder, record)
              )
              const round = readRound(folder, run, h, hostname(), slot, 0, seen)
              save(join(folder, 'result.json'), round)
              console.log(JSON.stringify({ index, slot, ...round }))
              return round
            } catch (error) {
              save(join(folder, 'failure.json'), { error: String(error) })
              throw error
            }
          },
        })
        save(join(dir, 'measurements.json'), result)
      } finally {
        if (serial && installedHash) uninstallOwned(device)
      }
    },
    serial
  )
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
    options: {
      serial: { type: 'string' },
      history: { type: 'string' },
      'merged-tip': { type: 'boolean' },
      recalibrate: { type: 'boolean' },
    },
  })
  const [command, folder, ...extra] = positionals
  assert.ok(
    ['low-end', 'pr', 'aa', 'canary', 'nightly', 'suite', 'browser'].includes(command) &&
      !extra.length &&
      (values.serial === undefined ||
        (command === 'nightly' && values.serial.length > 0)) &&
      (!values.recalibrate || command === 'low-end') &&
      ((!values['merged-tip'] && values.history === undefined) ||
        command === 'nightly' ||
        command === 'suite'),
    'Usage: bun tests/perf/native-timing/measure.ts <pr|aa|canary|nightly|suite|browser> [new-directory] [--serial USB_SERIAL] [--history file] [--merged-tip]'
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
  requireFresh(policy, command === 'nightly' || Boolean(values.recalibrate))
  const profile = values.serial ? 'physical-low-end' : 'low-end'
  // Only share immutable artifacts built in this invocation. Each measurement
  // owns its reservation and boots a fresh device, even in the validation suite.
  const builds = new Map<string, { app: App; apk: string }>()
  function build(commit: string, apk: string, canary = false) {
    const key = commit + (canary ? '-extra-render' : '')
    const prior = builds.get(key)
    if (prior) {
      cpSync(prior.apk, apk)
      return prior.app
    }
    const app = buildRevision(commit, apk, canary)
    builds.set(key, { app, apk })
    return app
  }
  let detectedExtraRender = false
  async function measure(
    mode: Mode,
    dir: string,
    refs = revisions(mode, Boolean(values['merged-tip']))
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
      if (mode === 'pr') {
        assert.ok(run.apps.candidate)
        requireDistinct({ parent: run.apps.parent, candidate: run.apps.candidate })
      }
      await collect(dir, run, values.serial)
    })
    const replay = await verifyRun(dir, policy, { mode, profile, ...refs })
    const { result } = replay
    console.log(mode, result.verdict, dir)
    if (result.advisory.length) console.log(comparisonReport(result).join('\n'))
    if (mode === 'canary') {
      detectedExtraRender = provesCanary(result)
      save(join(dir, 'canary.json'), { injectedRendersPerPress: 1, detectedExtraRender })
      console.log('Verified one extra React commit on every press', detectedExtraRender)
    }
    if (result.verdict === 'measured') {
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
      // Search probes use the same absolute limits as the breached nightly.
      // They must never pollute the main series or start recursive searches.
      if (mode === 'bisect') return entry.verdict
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
                async (_good, candidate) => {
                  const verdict = await measure(
                    'bisect',
                    join(dir, 'bisect-' + candidate),
                    { base: candidate }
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
      !detectedExtraRender ||
      results.canary !== 'FAIL' ||
      results.aa !== 'PASS' ||
      results.pr !== 'PASS' ||
      results.nightly !== 'PASS'
    )
      process.exitCode = 1
  } else {
    const verdict = await measure(
      command === 'low-end' ? (values.recalibrate ? 'nightly' : 'pr') : (command as Mode),
      root
    )
    process.exitCode = verdict === 'PASS' ? 0 : verdict === 'blocked-by-noise' ? 2 : 1
  }
}

export function jsonBase(): Policy {
  return JSON.parse(git('show', mergeBase() + ':' + budgetPath))
}

if (import.meta.main) {
  // Preserve the strict positional interface used by the original lanes.
  function legacyArguments() {
    const [profile, folder, mode, ...extra] = process.argv.slice(2)
    assert.ok(
      ['low-end', 'browser'].includes(profile) &&
        folder &&
        !extra.length &&
        (!mode || (profile === 'low-end' && mode === '--recalibrate')),
      'Usage: bun tests/perf/native-timing/measure.ts <low-end|browser> <new-evidence-dir> [--recalibrate]'
    )
  }

  if (!['aa', 'canary', 'pr', 'nightly', 'suite'].includes(process.argv[2]))
    legacyArguments()
  if (process.env.NATIVE_TIMING_BUDGETS_LEADER !== '1') startWorker()
  else await main()
}
