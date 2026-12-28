import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { availableParallelism, hostname, loadavg } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { contenders, groupLeftovers } from './process-state'
export { contenders, groupLeftovers } from './process-state'

const studioReader =
  '/Users/AI-Test/bs-test/a107/ops/studio-tools/native-timing-budgets/timing-state'
const useStudioReader = () => process.env.STUDIO_NATIVE_TIMING_BUDGETS_INVENTORY === '1'

export function save(path: string, record: unknown) {
  writeFileSync(path + '.partial', JSON.stringify(record, null, 2) + '\n')
  renameSync(path + '.partial', path)
}
export function json<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8'))
}

type Sample = {
  at: number
  load: number
  cpus: number
  hidIdleMs: number | null
  contenders: string[]
}
export type Observation = {
  host: string
  mode: 'local-mac' | 'hosted-linux'
  wait: Sample[]
  samples: Sample[]
}
const pollMs = 5000,
  maxWait = 20 * 60000

// Only process IDs cross the managed runner boundary.
function studioProcessIds(query: 'contenders' | 'leftovers', target: number): number[] {
  const value: unknown = JSON.parse(
    execFileSync(studioReader, [query, String(target)], {
      encoding: 'utf8',
      timeout: 5000,
    })
  )
  assert.ok(
    Array.isArray(value) && value.every((pid) => Number.isSafeInteger(pid) && pid > 0)
  )
  return value
}

function sample(mode: Observation['mode'], emulatorPid?: number): Sample {
  let hidIdleMs = null
  if (mode === 'local-mac') {
    const output = execFileSync(
      '/usr/sbin/ioreg',
      ['-r', '-c', 'IOHIDSystem', '-d', '1', '-l', '-w', '0'],
      { encoding: 'utf8', timeout: 2000 }
    )
    const idle = [...output.matchAll(/"HIDIdleTime" = (\d+)/g)].map(
      (m) => Number(m[1]) / 1e6
    )
    assert.ok(idle.length, 'HID idle unavailable')
    hidIdleMs = Math.min(...idle)
  }
  const active = useStudioReader()
    ? studioProcessIds('contenders', emulatorPid ?? 0).map((pid) => 'pid ' + pid)
    : contenders(
        execFileSync('ps', ['-axo', 'pid=,ppid=,command='], {
          encoding: 'utf8',
          timeout: 3000,
          maxBuffer: 8 * 1024 * 1024,
        }),
        emulatorPid
      )
  return {
    at: Date.now(),
    load: loadavg()[0],
    cpus: availableParallelism(),
    hidIdleMs,
    contenders: active,
  }
}
function quiet(s: Sample, mode: Observation['mode']) {
  assert.ok(
    Number.isSafeInteger(s.at) &&
      s.at > 0 &&
      Number.isFinite(s.load) &&
      s.load >= 0 &&
      Number.isSafeInteger(s.cpus) &&
      s.cpus > 0 &&
      Array.isArray(s.contenders),
    'Invalid host sample'
  )
  assert.ok(
    mode === 'local-mac'
      ? s.hidIdleMs !== null && Number.isFinite(s.hidIdleMs) && s.hidIdleMs >= 0
      : s.hidIdleMs === null,
    'Invalid HID sample'
  )
  return (
    s.load / s.cpus < 1 &&
    (s.hidIdleMs === null || s.hidIdleMs >= 60000) &&
    s.contenders.length === 0
  )
}
export function validateObservation(o: Observation, first: number, last: number) {
  assert.ok(
    o.host &&
      ['local-mac', 'hosted-linux'].includes(o.mode) &&
      o.wait.length &&
      o.samples.length,
    'Missing admission'
  )
  const start = o.wait[o.wait.length - 1]
  assert.ok(
    start.at - o.wait[0].at <= maxWait && quiet(start, o.mode),
    'Busy at admission'
  )
  assert.ok(
    Number.isSafeInteger(first) &&
      Number.isSafeInteger(last) &&
      start.at <= first &&
      first <= last &&
      last <= o.samples[o.samples.length - 1].at,
    'Timing outside observed interval'
  )
  let prev = o.wait[0].at
  for (const s of [...o.wait, ...o.samples]) {
    quiet(s, o.mode)
    assert.ok(s.at >= prev && s.at - prev <= 15000, 'Host sampling gap')
    prev = s.at
  }
  for (const s of o.samples) {
    assert.ok(!s.contenders.length, 'Another VM, simulator or build is running')
    assert.ok(
      quiet(s, o.mode) && (s.hidIdleMs === null || s.at - s.hidIdleMs < start.at),
      'Contaminated host timing'
    )
  }
}
export function waitBudget() {
  return { remainingMs: maxWait }
}
export function chargeWait(budget: ReturnType<typeof waitBudget>, ms: number) {
  assert.ok(
    Number.isFinite(ms) && ms >= 0 && ms <= budget.remainingMs,
    'Quiet host admission timed out after 20 minutes'
  )
  budget.remainingMs -= ms
}
export async function admitted<T>(
  dir: string,
  measure: () => Promise<T>,
  budget: ReturnType<typeof waitBudget>,
  emulatorPid?: number
) {
  const mode = process.platform === 'darwin' ? 'local-mac' : 'hosted-linux'
  assert.ok(
    mode === 'local-mac' ||
      (process.platform === 'linux' &&
        process.env.GITHUB_ACTIONS === 'true' &&
        process.env.RUNNER_ENVIRONMENT === 'github-hosted'),
    'HID-less admission requires hosted Linux'
  )
  const o: Observation = { host: hostname(), mode, wait: [], samples: [] }
  const path = join(dir, 'admission.json'),
    began = performance.now()
  let admitted = false
  while (!admitted) {
    const s = sample(mode, emulatorPid)
    o.wait.push(s)
    save(path, o)
    if (performance.now() - began > budget.remainingMs)
      throw Error('Quiet host admission timed out after 20 minutes')
    admitted = quiet(s, mode)
    if (!admitted)
      await sleep(Math.min(pollMs, budget.remainingMs - (performance.now() - began)))
  }
  chargeWait(budget, performance.now() - began)
  const observe = () => {
    o.samples.push(sample(mode, emulatorPid))
    save(path, o)
  }
  let samplingError: unknown
  const clock = setInterval(() => {
    try {
      observe()
    } catch (error) {
      samplingError = error
    }
  }, pollMs)
  const first = Date.now()
  try {
    return await measure()
  } finally {
    clearInterval(clock)
    const last = Date.now()
    observe()
    if (samplingError) throw samplingError
    validateObservation(o, first, last)
  }
}

// An interrupted host command leaves its exclusive claim in place for the owner to inspect.
export async function reserved<T>(
  dir: string,
  run: () => Promise<T>,
  // Every checkout on the Studio shares one fixed reservation path.
  lock = existsSync('/Users/AI-Test/bs-test/a107/tmp')
    ? '/Users/AI-Test/bs-test/a107/tmp/thestralui-native-timing-budgets.lock'
    : '/tmp/thestralui-native-timing-budgets.lock'
) {
  mkdirSync(dir, { recursive: false })
  const claim = {
    pid: process.pid,
    processGroup: 0,
    host: hostname(),
    directory: dir,
    started: Date.now(),
  }
  let acquired = false,
    first: { error: unknown } | undefined
  const failed = (error: unknown, extra = {}) =>
    save(join(dir, 'final-budget-failure.json'), {
      ...claim,
      error: String(error),
      ...extra,
    })
  function interrupted(signal: NodeJS.Signals) {
    failed('Interrupted by ' + signal)
    process.exit(1)
  }
  const onInt = () => interrupted('SIGINT'),
    onTerm = () => interrupted('SIGTERM')
  try {
    const fd = openSync(lock, 'wx', 0o600)
    try {
      claim.processGroup = Number(
        execFileSync(
          useStudioReader() ? studioReader : 'ps',
          useStudioReader()
            ? ['group', String(process.pid)]
            : ['-o', 'pgid=', '-p', String(process.pid)],
          {
            encoding: 'utf8',
          }
        ).trim()
      )
      assert.ok(
        Number.isSafeInteger(claim.processGroup) && claim.processGroup === claim.pid,
        'Timing needs its own process group'
      )
      writeFileSync(fd, JSON.stringify(claim))
      acquired = true
    } catch (error) {
      // The exclusive claim is ours and no measurement worker has started.
      rmSync(lock)
      throw error
    } finally {
      closeSync(fd)
    }
    save(join(dir, 'reservation.json'), claim)
    process.once('SIGINT', onInt)
    process.once('SIGTERM', onTerm)
    return await run()
  } catch (error) {
    first = { error }
    failed(error)
    throw error
  } finally {
    process.off('SIGINT', onInt)
    process.off('SIGTERM', onTerm)
    if (acquired && existsSync(lock)) {
      try {
        const remaining = () =>
          useStudioReader()
            ? studioProcessIds('leftovers', claim.processGroup)
            : groupLeftovers(
                execFileSync('ps', ['-axo', 'pid=,pgid=,comm='], { encoding: 'utf8' }),
                claim.processGroup
              )
        // Android's child helpers can outlive qemu by a few seconds. Do not
        // release the reservation until every worker has actually exited.
        const deadline =
          Date.now() + (existsSync(join(dir, 'avd-removed.json')) ? 15000 : 0)
        let leftovers = remaining()
        while (leftovers.length && Date.now() < deadline) {
          await sleep(250)
          leftovers = remaining()
        }
        save(join(dir, 'reservation-end.json'), {
          processGroup: claim.processGroup,
          at: Date.now(),
          leftovers,
        })
        assert.deepEqual(leftovers, [], 'Timing process group still has workers')
        rmSync(lock)
      } catch (error) {
        // Keep the first error; the leftover failure is recorded beside it.
        if (first) failed(first.error, { leftoverError: String(error) })
        else {
          failed(error)
          throw error
        }
      }
    }
  }
}
