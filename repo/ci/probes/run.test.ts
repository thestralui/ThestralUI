import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fingerprint } from '../lib/exceptions'
import { assertGateFails, runFixtureGate, withGateFixture } from './self-test'

const name = 'conflict-markers'
const fixture = join(import.meta.dir, 'fixtures/source')
const path = 'code/example.ts'
const snippet = '<<<<<<< local'
const site = { path, rule: 'conflict-marker', snippet }
const entry = {
  fingerprint: fingerprint(site, 1),
  path,
  rule: site.rule,
  owner: 'thestral-ui',
  reason: 'The fixture exercises the merge marker scanner.',
  expires: '2027-03-01',
}

async function baseline(root: string, row: object) {
  const dir = join(root, 'repo/ci/baselines')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, name + '.json'), JSON.stringify({ entries: [row] }))
}

test('the example gate fails on a merge marker in a clean source fixture', async () => {
  await assertGateFails(
    fixture,
    name,
    (root) => appendFile(join(root, path), snippet + '\n'),
    /new .*code\/example\.ts:2 .*conflict-marker/
  )
})

test('a history-free source export honors ignore rules and reports a new marker', async () => {
  await withGateFixture(fixture, name, async (root) => {
    await rm(join(root, '.git'), { recursive: true, force: true })
    await writeFile(join(root, '.gitignore'), 'code/generated.ts\n')
    await writeFile(join(root, 'code/generated.ts'), snippet + '\n')
    const clean = runFixtureGate(root, [name])
    expect(clean.status, clean.output).toBe(0)
    await appendFile(join(root, path), snippet + '\n')
    const seeded = runFixtureGate(root, [name])
    expect(seeded.status, seeded.output).toBe(1)
    expect(seeded.output).toMatch(/new .*code\/example\.ts:2 .*conflict-marker/)
    expect(seeded.output).not.toContain('code/generated.ts')
  })
})

test('S-18 fails on a seeded stale exception', async () => {
  await assertGateFails(
    fixture,
    name,
    (root) => baseline(root, entry),
    /stale .*code\/example\.ts/
  )
})

test('S-18 fails on a seeded expired live exception', async () => {
  await assertGateFails(
    fixture,
    name,
    async (root) => {
      await appendFile(join(root, path), snippet + '\n')
      await baseline(root, { ...entry, expires: '2000-01-01' })
    },
    /expired .*code\/example\.ts/
  )
})

test('S-22 fails when a counted allowance has a surplus', async () => {
  await assertGateFails(
    fixture,
    name,
    async (root) => {
      await appendFile(join(root, path), snippet + '\n')
      await baseline(root, { ...entry, count: 2 })
    },
    /surplus .*code\/example\.ts/
  )
})

test('S-22 fails when an expiry exceeds retirement', async () => {
  await assertGateFails(
    fixture,
    name,
    (root) => baseline(root, { ...entry, expires: '2027-03-02' }),
    /retirement date 2027-03-01/
  )
})

test('discovers gates, isolates a selected gate and continues after a broken gate', async () => {
  await withGateFixture(fixture, name, async (root) => {
    const gates = join(root, 'repo/ci/probes')
    await writeFile(join(gates, 'broken.gate.ts'), "throw Error('broken plugin')")
    await writeFile(
      join(gates, 'notes.gate.ts'),
      `export const name = 'notes'
      export const description = 'Fixture notes'
      export async function run() { return { violations: [], notes: ['scanned the fixture'] } }`
    )
    const all = runFixtureGate(root)
    expect(all.status).toBe(1)
    expect(all.output).toContain('broken plugin')
    expect(all.output).toContain('PASS conflict-markers')
    expect(all.output).toContain('scanned the fixture')
    expect(runFixtureGate(root, [name]).status).toBe(0)
    expect(runFixtureGate(root, ['missing']).status).toBe(1)
    await mkdir(join(root, 'repo/ci/baselines'), { recursive: true })
    await writeFile(join(root, 'repo/ci/baselines/removed.json'), '{"entries":[]}')
    expect(runFixtureGate(root).output).toContain('removed.json')
  })
})

test('a normal run, malformed write request and CI write request preserve the baseline', async () => {
  await withGateFixture(fixture, name, async (root) => {
    await baseline(root, entry)
    const file = join(root, 'repo/ci/baselines', name + '.json')
    const original = await readFile(file, 'utf8')
    const flags = [
      '--write-baseline',
      '--reason',
      entry.reason,
      '--expires',
      entry.expires,
    ]
    for (const args of [[name], flags, [name, '--write-baseline'], [name, '--typo']]) {
      const run = runFixtureGate(root, args)
      expect(run.status, run.output).toBe(1)
      expect(await readFile(file, 'utf8')).toBe(original)
    }
    for (const env of [{ CI: 'true' }, { GITHUB_ACTIONS: 'true' }]) {
      const result = runFixtureGate(root, [name, ...flags], { ...process.env, ...env })
      expect(result.status).toBe(1)
      expect(result.output).toContain('disabled in CI')
      expect(await readFile(file, 'utf8')).toBe(original)
    }
  })
})

test('explicit bootstrap creates the reviewed snapshot once locally and is refused in CI', async () => {
  await withGateFixture(fixture, name, async (root) => {
    await appendFile(join(root, path), snippet + '\n')
    const clock = join(root, 'clock.ts')
    await writeFile(
      clock,
      "import { setSystemTime } from 'bun:test'; setSystemTime(new Date('2026-12-01T00:00:00Z'))"
    )
    const cli = (...args: string[]) =>
      spawnSync(
        process.execPath,
        ['--preload', clock, join(import.meta.dir, 'run.ts'), name, ...args],
        { cwd: root, encoding: 'utf8' }
      )
    const flags = [
      '--write-baseline',
      '--reason',
      entry.reason,
      '--expires',
      entry.expires,
    ]
    const file = join(root, 'repo/ci/baselines', name + '.json')
    const write = cli(...flags)
    if ('CI' in process.env || 'GITHUB_ACTIONS' in process.env) {
      expect(write.status).toBe(1)
      expect(write.stderr).toContain('disabled in CI')
      expect(await Bun.file(file).exists()).toBe(false)
      await baseline(root, entry)
    } else {
      expect(write.status, write.stderr).toBe(0)
      expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ entries: [entry] })
      expect(cli(...flags).status).toBe(1)
    }
    expect(cli().status).toBe(0)
    await appendFile(join(root, path), snippet + '\n')
    expect(cli().status).toBe(1)
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ entries: [entry] })
  })
})
