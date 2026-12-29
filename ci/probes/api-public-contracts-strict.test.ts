import { expect, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { proveGateRejection, runFixtureGate } from './self-test'

test('strict source and excluded tests both reject untyped consumer inputs', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'thestralui-api-public-contracts-strict-'))
  const root = join(temp, 'repo')
  try {
    const dir = join(root, 'ci/probes')
    const pkg = join(root, 'packages/core/fixture')
    await mkdir(dir, { recursive: true })
    await mkdir(join(pkg, '__tests__'), { recursive: true })
    await symlink(
      join(import.meta.dir, 'api-public-contracts-strict.gate.ts'),
      join(dir, 'api-public-contracts-strict.gate.ts')
    )
    await writeFile(join(root, '.gitignore'), 'ignored.ts\n')
    await writeFile(join(root, 'ignored.ts'), 'export const ignored = (input) => input\n')
    await writeFile(join(root, 'package.json'), '{"private":true}')
    await writeFile(join(pkg, 'package.json'), '{"name":"fixture"}')
    await writeFile(
      join(root, 'tsconfig.json'),
      '{"compilerOptions":{"strict":false,"noImplicitAny":false},"exclude":["**/__tests__"]}'
    )
    await writeFile(
      join(pkg, 'index.ts'),
      'export const double = (value: number) => value * 2\n'
    )
    await writeFile(
      join(root, 'fixture-clock.mjs'),
      "import { setSystemTime } from 'bun:test'; setSystemTime(new Date('2026-12-01T00:00:00Z'))"
    )
    await writeFile(join(root, 'bunfig.toml'), 'preload = ["./fixture-clock.mjs"]\n')
    const name = 'api-public-contracts-strict'
    const env = { ...process.env, TMPDIR: temp }
    const before = runFixtureGate(root, [name], env)
    expect(before.status, before.output).toBe(0)
    await writeFile(join(pkg, 'index.ts'), 'export const double = (value) => value * 2\n')
    await writeFile(
      join(pkg, '__tests__/smoke.test.ts'),
      'export const smoke = (input) => input\nexport const bad: string = null\n'
    )
    const after = runFixtureGate(root, [name], env)
    expect(after.status, after.output).toBe(1)
    proveGateRejection(
      name,
      before,
      after,
      /new packages\/core\/fixture\/index.ts:1 \[TS7006\]/
    )
    expect(after.output).toMatch(/new packages\/core\/fixture\/index.ts:1 \[TS7006\]/)
    expect(after.output).toMatch(
      /new packages\/core\/fixture\/__tests__\/smoke.test.ts:1 \[TS7006\]/
    )
    expect(after.output).toMatch(
      /new packages\/core\/fixture\/__tests__\/smoke.test.ts:2 \[TS2322\]/
    )
    const entries = Array.from(
      after.output.matchAll(/new (.*?):\d+ \[(TS\d+)\].*?\(([a-f0-9]{64})\)$/gm),
      ([, path, rule, fingerprint]) => ({
        path,
        rule,
        fingerprint,
        owner: 'thestral-ui',
        reason: 'Existing untyped fixture inputs.',
        expires: '2027-03-01',
      })
    )
    expect(entries).toHaveLength(3)
    await mkdir(join(root, 'ci/baselines'), { recursive: true })
    await writeFile(
      join(root, 'ci/baselines', name + '.json'),
      JSON.stringify({ entries })
    )
    const cached = runFixtureGate(root, [name], env)
    expect(cached.status, cached.output).toBe(0)
    await writeFile(
      join(pkg, 'index.ts'),
      'export const double = (value: number) => value * 2\n'
    )
    const reduced = runFixtureGate(root, [name], env)
    expect(reduced.status, reduced.output).toBe(1)
    expect(reduced.output).toContain('stale packages/core/fixture/index.ts [TS7006]')
    await writeFile(
      join(pkg, 'tsconfig.json'),
      '{"compilerOptions":{"moduleResolution":"node"}}'
    )
    await writeFile(join(pkg, 'legacy.ts'), 'export const legacy = (value) => value\n')
    const legacy = runFixtureGate(root, [name], env)
    expect(legacy.status, legacy.output).toBe(1)
    expect(legacy.output).toContain('packages/core/fixture/tsconfig.json:1 [TS5108]')
    expect(legacy.output).toContain('new packages/core/fixture/legacy.ts:1 [TS7006]')
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}, 120000)

test('build typecheck propagates compiler exit status and streams its output', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-api-public-contracts-tsc-'))
  try {
    const tsc = join(dir, 'tsc')
    await writeFile(tsc, '#!/bin/sh\nprintf "%s\\n" "$@"\nexit "$TSC_STATUS"\n')
    await chmod(tsc, 0o755)
    for (const status of [42, 0]) {
      const result = spawnSync(
        resolve(import.meta.dir, '../../repo/build/typecheck.sh'),
        ['error-free-file'],
        {
          env: {
            ...process.env,
            PATH: dir + ':' + process.env.PATH,
            TSC_STATUS: String(status),
          },
          encoding: 'utf8',
        }
      )
      expect(result.status).toBe(status)
      expect(result.stdout).toContain('error-free-file')
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}, 120000)
