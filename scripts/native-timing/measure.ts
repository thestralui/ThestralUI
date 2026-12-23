import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { admitted, json, reserved, save, waitBudget } from './admission'
import { captureTrial, type TrialRecord } from './android'
import { measureBrowser } from './browser'
import { appId, buildRevision } from './build'
import { withDevice } from './device'
import {
  calibration,
  comparePair,
  pending,
  protectReference,
  replay,
  reuse,
  roles,
  verifyBudget,
  verifySession,
  type Budget,
  type Session,
} from './evidence'
import { apkIdentity, budgetPath, probeBlobs } from './identity'

async function android(dir: string, recalibrate: boolean) {
  const root = process.cwd(),
    b = json<Budget>(budgetPath),
    blobs = probeBlobs(root)
  if (!recalibrate) verifyBudget(b, root)
  assert.ok(
    recalibrate || b.reference !== pending,
    'Use --recalibrate for the initial pending reference'
  )
  const apk = (role: string) => join(dir, role + '.apk')
  const parent = process.env.NATIVE_TIMING_BUDGETS_PARENT_REF || 'HEAD^1'
  const apps = {
    parent: buildRevision(parent, apk('parent')),
    candidate: buildRevision('HEAD', apk('candidate')),
  }
  assert.notEqual(
    apps.parent.commit,
    apps.candidate.commit,
    'Expected distinct revisions'
  )
  const session: Session = { profile: 'low-end', apps, probes: blobs }
  save(join(dir, 'session.json'), session)
  if (process.env.NATIVE_TIMING_BUDGETS_REUSE_FROM) {
    assert.ok(!recalibrate, 'Calibration requires fresh trials')
    const source = resolve(process.env.NATIVE_TIMING_BUDGETS_REUSE_FROM)
    const summary = reuse(source, b, apps.parent, apps.candidate)
    cpSync(source, join(dir, 'source'), {
      recursive: true,
    })
    save(join(dir, 'reuse.json'), { sourceCommit: apps.parent.commit, summary })
    return
  }
  await withDevice(dir, async (device, h, pid) => {
    const errors: string[] = [],
      wait = waitBudget()
    for (let index = 1; index <= 3; index++)
      for (const role of roles) {
        const folder = join(dir, role + '-' + index)
        mkdirSync(folder)
        try {
          if (
            device('shell', 'pm', 'list', 'packages', appId)
              .split(/\r?\n/)
              .includes('package:' + appId)
          ) {
            assert.equal(device('uninstall', appId), 'Success')
          }
          device('install', apk(role))
          assert.equal(device('shell', 'pm', 'clear', appId), 'Success')
          const location = device('shell', 'pm', 'path', appId).match(
            /^package:(\/[^\n]+\/base\.apk)$/
          )?.[1]
          assert.ok(location, 'Expected one installed APK')
          const pulled = join(dir, 'installed.apk')
          device('pull', location, pulled)
          const installed = apkIdentity(pulled)
          rmSync(pulled)
          assert.equal(
            installed.apkSha256,
            apps[role].apkSha256,
            'Installed APK differs from built bytes'
          )
          const record: TrialRecord = {
            index,
            role,
            serial: h.serial,
            bootId: h.bootId,
            installedSha256: installed.apkSha256,
            start: 0,
            end: 0,
            scales: [],
            steps: [],
          }
          await admitted(folder, () => captureTrial(device, h, folder, record), wait, pid)
        } catch (e) {
          save(join(folder, 'failure.json'), { error: String(e) })
          errors.push(role + '-' + index + ' ' + String(e))
          // A busy host cannot qualify subsequent trials in this reservation.
          if (/admission timed out|Contaminated host|Host sampling gap/.test(String(e)))
            throw e
        }
      }
    if (errors.length) throw Error(errors.join('\n'))
  })
  const result = replay(dir, blobs)
  save(join(dir, 'measurements.json'), result.pair)
  const reference = recalibrate ? calibration(result) : b
  if (b.limits !== pending) comparePair(result.pair, b.limits)
  protectReference(reference, b)
  verifySession(dir, reference)
  save(join(dir, 'low-end-budget.json'), reference)
}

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

if (import.meta.main) {
  const [profile, folder, mode, ...extra] = process.argv.slice(2)
  assert.ok(
    ['low-end', 'browser'].includes(profile) &&
      folder &&
      !extra.length &&
      (!mode || (profile === 'low-end' && mode === '--recalibrate')),
    'Usage: bun scripts/native-timing/measure.ts <low-end|browser> <new-evidence-dir> [--recalibrate]'
  )
  if (process.env.NATIVE_TIMING_BUDGETS_LEADER !== '1') {
    const worker = spawn(process.execPath, process.argv.slice(1), {
      detached: true,
      stdio: 'inherit',
      env: { ...process.env, NATIVE_TIMING_BUDGETS_LEADER: '1' },
    })
    const forward = (signal: NodeJS.Signals) => {
      if (worker.pid) process.kill(-worker.pid, signal)
    }
    const interrupt = () => forward('SIGINT'),
      terminate = () => forward('SIGTERM')
    process.on('SIGINT', interrupt)
    process.on('SIGTERM', terminate)
    const status = await new Promise<number>((ok, fail) => {
      worker.once('error', fail)
      worker.once('close', (code) => ok(code ?? 1))
    })
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', terminate)
    process.exit(status)
  }
  const dir = resolve(folder)
  await reserved(dir, async () => {
    let verdict = 'failed'
    try {
      if (profile === 'browser') await measureBrowser(dir)
      else {
        await android(dir, mode === '--recalibrate')
        if (existsSync(join(dir, 'reuse.json'))) validateReuse(dir, json(budgetPath))
      }
      verdict = 'passed'
    } finally {
      const file = ['measurements.json', 'reuse.json', 'web-runtime-baseline.json'].find(
        (f) => existsSync(join(dir, f))
      )
      const session = existsSync(join(dir, 'session.json'))
        ? json<Session>(join(dir, 'session.json'))
        : undefined
      save(join(dir, 'history.json'), {
        profile,
        verdict,
        parent: session?.apps.parent.commit,
        candidate: session?.apps.candidate.commit,
        result: file ? json(join(dir, file)) : null,
      })
    }
  })
  console.log('Evidence verified at ' + dir)
}
