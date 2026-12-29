import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import {
  baselinePath,
  checkDefaultApp,
  checkTransfer,
  measureDefaultApp,
  serveAssets,
} from '../../tests/perf/web/check-default-app.mjs'
import { proveGateRejection, runFixtureGate } from './self-test'

test('the built web styled-view has no native-only transform dependency', async () => {
  const { styledViewInputs } = await measureDefaultApp()
  expect(styledViewInputs.some((input) => input.endsWith('.native.js'))).toBe(false)
})

test.each(['performance-budgets-default-app', 'performance-budgets-cold-transfer'])(
  '%s fails on a base-only cold overage before exception matching',
  async (gate) => {
    const root = await mkdtemp(join(tmpdir(), 'thestralui-app-base-'))
    try {
      const base = join(root, 'base')
      await mkdir(join(root, 'ci/probes'), { recursive: true })
      const file = gate + '.gate.ts'
      await symlink(join(import.meta.dir, file), join(root, 'ci/probes', file))
      const observed = {
        node: '24.22.3',
        zlib: 'test',
        libraryGzip: 100,
        coldGzip: 200,
        inputs: {},
        styledViewInputs: [],
        assets: [],
      }
      for (const dir of [base, root]) {
        await mkdir(join(dir, 'tests/perf/web'), { recursive: true })
        await writeFile(join(dir, baselinePath), JSON.stringify(observed))
      }
      await writeFile(
        join(root, 'tests/perf/web/check-default-app.mts'),
        'console.log(' + JSON.stringify(JSON.stringify(observed)) + ')'
      )
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        PERFORMANCE_BUDGETS_BASE_DIR: base,
      }
      delete env.PERFORMANCE_BUDGETS_BASE_REF
      delete env.GITHUB_ACTIONS
      delete env.CI
      const before = runFixtureGate(root, [gate], env)
      expect(runFixtureGate(root, [gate], env).status).toBe(0)
      await writeFile(
        join(base, baselinePath),
        JSON.stringify({ ...observed, coldGzip: 199 })
      )
      const result = runFixtureGate(
        root,
        [
          gate,
          '--write-baseline',
          '--reason',
          'Regression fixture',
          '--expires',
          '2027-03-01',
        ],
        env
      )
      expect(result.status, result.output).toBe(1)
      proveGateRejection(gate, before, result, /exceeding base ceiling 199 B/)
      expect(result.output).toContain('exceeding base ceiling 199 B')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }
)

test('S-46 and P-32 reject a one-byte overage and a changed set of emitted library inputs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-app-budget-'))
  try {
    const baseline = {
      node: '24.22.3',
      zlib: 'test',
      libraryGzip: 100,
      coldGzip: 200,
      inputs: { 'app.js': ['fixture.tsx'], 'app.css': ['reset.css'] },
      styledViewInputs: ['view.mjs'],
    }
    const file = join(dir, 'baseline.json')
    await writeFile(file, JSON.stringify(baseline))
    const run = async (base?: typeof baseline) =>
      checkDefaultApp(baseline, JSON.parse(await readFile(file, 'utf8')), base)
    expect(await run()).toEqual([])
    for (const metric of ['libraryGzip', 'coldGzip'] as const) {
      const smaller = { ...baseline, [metric]: baseline[metric] - 1 }
      await expect(run(smaller)).rejects.toThrow(new RegExp(metric + '.*base'))
      await writeFile(file, JSON.stringify(smaller))
      await expect(run(baseline)).rejects.toThrow(new RegExp(metric + '.*candidate'))
      await writeFile(
        file,
        JSON.stringify({ ...baseline, [metric]: baseline[metric] + 1 })
      )
      await expect(run()).rejects.toThrow(new RegExp(metric + '.*first'))
      await writeFile(file, JSON.stringify(baseline))
    }
    await writeFile(
      file,
      JSON.stringify({
        ...baseline,
        inputs: { ...baseline.inputs, 'app.css': ['extra.css'] },
        styledViewInputs: [],
      })
    )
    expect((await run()).map((v) => v.rule).sort()).toEqual([
      'default-inputs',
      'styled-view-inputs',
    ])
    expect(
      checkDefaultApp(
        {
          ...baseline,
          styledViewInputs: ['packages/thestralui/dist/esm/entries/icons/all.mjs'],
        },
        baseline
      ).map((v) => v.rule)
    ).toContain('styled-view-leak')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('P-33 rejects missing, duplicated and misreported cold responses and page errors', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-app-transfer-'))
  try {
    await writeFile(join(dir, 'app.js'), 'document.body.dataset.ready = "yes"')
    const raw = await readFile(join(dir, 'app.js'))
    const gzip = gzipSync(raw, { level: 9 })
    const assets = [{ name: 'app.js', raw: raw.length, gzip: gzip.length, body: gzip }]
    const server = await serveAssets(assets)
    try {
      const response = await fetch(server.origin + '/app.js')
      expect(response.headers.get('content-encoding')).toBe('gzip')
      expect(await response.text()).toBe(raw.toString())
      const entry = {
        url: server.origin + '/app.js',
        encoded: Number(response.headers.get('content-length')),
        decoded: raw.length,
      }
      const run = (entries = [entry], errors: string[] = []) =>
        checkTransfer(assets, server, entries, errors)
      expect(() => run()).not.toThrow()
      expect(() => run([])).toThrow(/resource/)
      expect(() => run([entry, entry])).toThrow(/resource/)
      expect(() => run([{ ...entry, encoded: entry.encoded - 1 }])).toThrow(/encoded/)
      expect(() => run([{ ...entry, decoded: entry.decoded - 1 }])).toThrow(/decoded/)
      expect(() => run([entry], ['page crashed'])).toThrow(/page crashed/)
      await fetch(entry.url)
      expect(() => run()).toThrow(/served/)
    } finally {
      await server.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
