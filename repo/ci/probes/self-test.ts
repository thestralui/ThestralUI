import { expect } from 'bun:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { cp, mkdir, mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function withGateFixture(
  fixture: string,
  name: string,
  inspect: (root: string) => Promise<void>
) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-gate-'))
  try {
    await cp(fixture, root, { recursive: true })
    const dir = join(root, 'repo/ci/probes')
    await mkdir(dir, { recursive: true })
    const file = name + '.gate.ts'
    await symlink(join(import.meta.dir, file), join(dir, file))
    await inspect(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

export function withSourceFixture(name: string, inspect: (root: string) => void) {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-gate-'))
  try {
    const dir = join(root, 'repo/ci/probes')
    mkdirSync(dir, { recursive: true })
    const file = name + '.gate.ts'
    symlinkSync(join(import.meta.dir, file), join(dir, file))
    inspect(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

export function runFixtureGate(root: string, args: string[] = [], env = process.env) {
  const started = performance.now()
  const result = spawnSync(process.execPath, [join(import.meta.dir, 'run.ts'), ...args], {
    cwd: root,
    env,
    encoding: 'utf8',
  })
  if (result.error) throw result.error
  const killed = result.signal
    ? `\n[run.ts ${args.join(' ')} killed by ${result.signal} after ${Math.round(performance.now() - started)} ms]`
    : ''
  return { status: result.status, output: result.stdout + result.stderr + killed }
}

type ProbeResult = void | string[] | { rule: string }[] | { violations: unknown[] }

export async function runCanaryProbe(probe: () => ProbeResult | Promise<ProbeResult>) {
  try {
    const report = await probe()
    const findings = Array.isArray(report) ? report : (report?.violations ?? [])
    return { status: findings.length ? 1 : 0, output: JSON.stringify(findings) }
  } catch (error) {
    return { status: 1, output: error instanceof Error ? error.message : String(error) }
  }
}

export async function assertGateFails(
  fixture: string,
  name: string,
  seed: (root: string) => Promise<void>,
  expected: RegExp
) {
  await withGateFixture(fixture, name, async (root) => {
    const before = runFixtureGate(root, [name])
    await seed(root)
    const after = runFixtureGate(root, [name])
    proveGateRejection(name, before, after, expected)
  })
}

export function proveGateRejection(
  name: string,
  before: { status: number | null; output: string },
  after: { status: number | null; output: string },
  expected: RegExp
) {
  expect(before.status, before.output).toBe(0)
  expect(after.status, after.output).toBe(1)
  expect(after.output).toMatch(expected)
  if (process.env.THESTRALUI_CANARY_RECEIPTS) {
    appendFileSync(process.env.THESTRALUI_CANARY_RECEIPTS, name + '\n')
  }
}
