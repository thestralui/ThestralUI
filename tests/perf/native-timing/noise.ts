import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { availableParallelism, hostname, loadavg } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { save } from './admission'
import { timing } from './config'

export type HostSample = {
  at: number
  load: number
  cores: number
  otherCpu: number
  pid: number
  builds: number[]
}
export type RoundObservation = { host: string; samples: HostSample[] }

// Match the actual executable or its script, not a shell, editor or grep
// whose arguments happen to contain the text of a build command.
function isBuild(command: string) {
  const [program, ...args] = command.split(/\s+/)
  const exe = basename(program)
  if (
    /^(gradlew?|xcodebuild|clang\+\+|ninja|swift-frontend|tsc(?:\.js)?|webpack(?:-cli)?|thestralui-build-workspace\.js)$/.test(
      exe
    )
  )
    return true
  if (/^(sh|bash|zsh)$/.test(exe)) return basename(args[0] ?? '') === 'gradlew'
  if (exe === 'java')
    return /(?:GradleWrapperMain|GradleMain|GradleDaemon|GradleWorkerMain|KotlinCompileDaemon)(?:\s|$)/.test(
      command
    )
  if (!/^(node|nodejs|npm|yarn|pnpm|bun|bunx|turbo)$/.test(exe)) return false
  const script = basename(args.find((arg) => !arg.startsWith('-')) ?? '')
  if (
    /^(tsc(?:\.js)?|webpack(?:-cli)?(?:\.js)?|thestralui-build(?:-workspace)?\.js)$/.test(
      script
    )
  )
    return true
  if (
    (exe === 'node' || exe === 'nodejs') &&
    !/^(?:npm|yarn|turbo|pnpm)(?:-cli)?(?:\.[cm]?js)?$/.test(script)
  )
    return false
  return args.some((arg) => /^(?:build(?:[:-][\w-]+)*|typecheck)$/.test(arg))
}

// Never retain other users' process arguments. Query working directories
// only for build tools. A busy VM counts toward CPU, an idle one is fine.
export function processLoad(
  ps: string,
  emulatorPid: number,
  root: string,
  directories: (pids: number[]) => Map<number, string> = workingDirectories
) {
  const rows = ps
    .trim()
    .split('\n')
    .map((line) => {
      const row = line.trim().match(/^(\d+)\s+(\d+)\s+([\d.]+)\s+(.+)$/)
      assert.ok(row && Number.isFinite(+row[3]), 'Invalid process CPU inventory')
      return { pid: +row[1], parent: +row[2], cpu: +row[3], command: row[4] }
    })
  const parents = new Map(rows.map((r) => [r.pid, r.parent]))
  const owned = (pid: number) => {
    const seen = new Set<number>()
    while (pid > 1 && !seen.has(pid)) {
      if (pid === emulatorPid || pid === process.pid) return true
      seen.add(pid)
      pid = parents.get(pid) ?? 0
    }
    return false
  }
  const candidates = rows.filter((row) => row.pid !== process.pid && isBuild(row.command))
  const dirs = directories(candidates.map((row) => row.pid))
  const inTree = (path: string) => path === root || path.startsWith(root + sep)
  const builds = candidates
    .filter(
      (row) => inTree(dirs.get(row.pid) ?? '') || row.command.split(/[\s=]/).some(inTree)
    )
    .map((row) => row.pid)
  let otherCpu = 0,
    pid = 0
  for (const row of rows) {
    if (row.cpu > otherCpu && !owned(row.pid)) {
      otherCpu = row.cpu
      pid = row.pid
    }
  }
  return { otherCpu, pid, builds }
}

function workingDirectories(pids: number[]) {
  const dirs = new Map<number, string>()
  if (!pids.length) return dirs
  // A single inventory keeps sampling bounded even during parallel builds.
  const result = spawnSync(
    'lsof',
    ['-nP', '-a', '-p', pids.join(','), '-d', 'cwd', '-Fn'],
    {
      encoding: 'utf8',
      timeout: 3000,
      maxBuffer: 8 * 1024 * 1024,
    }
  )
  if (result.error) throw result.error
  assert.ok(
    result.status === 0 || result.status === 1,
    'Cannot inspect build directories'
  )
  let current = 0
  for (const line of result.stdout.split('\n')) {
    if (line.startsWith('p')) current = Number(line.slice(1))
    if (line.startsWith('n/')) dirs.set(current, line.slice(1))
  }
  for (const pid of pids) {
    if (dirs.has(pid)) continue
    // A short-lived compiler worker can exit between the two inventories.
    try {
      process.kill(pid, 0)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ESRCH') continue
      throw error
    }
    throw Error('Cannot determine build directory for pid ' + pid)
  }
  return dirs
}

function sample(emulator: number): HostSample {
  const ps = execFileSync('ps', ['-axww', '-o', 'pid=,ppid=,%cpu=,command='], {
    encoding: 'utf8',
    timeout: 3000,
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, LC_ALL: 'C' },
  })
  return {
    at: Date.now(),
    load: loadavg()[0],
    cores: availableParallelism(),
    ...processLoad(ps, emulator, resolve(process.cwd())),
  }
}

export function validateNoise(
  o: RoundObservation,
  host: string,
  start: number,
  end: number
) {
  assert.ok(host && o.host === host, 'Host changed during measurement')
  assert.ok(
    Number.isSafeInteger(start) &&
      start > 0 &&
      Number.isSafeInteger(end) &&
      end > start &&
      o.samples.length >= 2 &&
      o.samples[0].at <= start &&
      o.samples.at(-1)!.at >= end,
    'Missing host coverage'
  )
  const spikes = new Set<string>()
  let previous = o.samples[0].at
  for (const s of o.samples) {
    assert.ok(
      Number.isSafeInteger(s.at) &&
        s.at > 0 &&
        s.at >= previous &&
        s.at - previous <= 15000,
      'Host sampling gap'
    )
    previous = s.at
    assert.ok(
      Number.isFinite(s.load) &&
        s.load >= 0 &&
        Number.isSafeInteger(s.cores) &&
        s.cores > 0 &&
        s.cores === o.samples[0].cores &&
        Number.isFinite(s.otherCpu) &&
        s.otherCpu >= 0 &&
        Number.isSafeInteger(s.pid) &&
        s.pid >= 0,
      'Invalid CPU sample'
    )
    assert.deepEqual(s.builds, [], 'Concurrent build in the timing worktree')
    if (s.load / s.cores > timing.maxLoadPerCore) spikes.add('load/cores')
    if (s.otherCpu > timing.maxOtherCpu) spikes.add('other CPU')
  }
  return [...spikes]
}

export async function observeRound(
  dir: string,
  pid: number,
  capture: () => Promise<void>
) {
  const observation: RoundObservation = { host: hostname(), samples: [] }
  const collect = () => {
    const s = sample(pid)
    observation.samples.push(s)
    save(join(dir, 'host.json'), observation)
    assert.deepEqual(s.builds, [], 'Concurrent build in the timing worktree')
  }
  collect()
  let error: unknown
  const timer = setInterval(() => {
    try {
      collect()
    } catch (e) {
      error ??= e
    }
  }, 2000)
  try {
    await capture()
  } finally {
    clearInterval(timer)
    collect()
  }
  if (error) throw error
}
