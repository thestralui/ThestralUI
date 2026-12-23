import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

const styled = 'code/comparisons/styled-view-size-baseline.json'
const starter = 'code/starters/zero-runtime/size-baseline.json'
const entries = 'code/comparisons/entry-size-baseline.json'
const bands = 'code/comparisons/size-bands.json'
const app = 'code/comparisons/default-app-size-baseline.json'
const runtime = 'code/comparisons/web-runtime-baseline.json'
const samples = {
  [styled]: { gzip: 31820, ceiling: 31970 },
  [starter]: { thresholds: { jsGzip: 0 }, baseline: { vite: { base: { jsGzip: 42 } } } },
  [entries]: {
    entries: {
      'fixture#Button': { gzip: 80, brotli: 60 },
      'fixture#Text': { gzip: 20, brotli: 16 },
    },
  },
  [bands]: { '@thestralui/button': 'simple' },
  [app]: { libraryGzip: 500, coldGzip: 950 },
  [runtime]: { budgets: { mountP95: { baseline: 20, allowance: 5 } } },
}

async function updateStyledFixture(gzip: number, ceiling: number) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-styled-ratchet-'))
  try {
    const worker = 'code/comparisons/check-styled-view-size.mts'
    await mkdir(join(root, 'code/comparisons/thestralui-bench'), { recursive: true })
    await mkdir(join(root, 'node_modules/.bin'), { recursive: true })
    await cp(worker, join(root, worker))
    await mkdir(join(root, 'scripts/lib'), { recursive: true })
    for (const file of ['budget.mjs', 'source-revision.mjs']) {
      const path = 'scripts/lib/' + file
      await cp(path, join(root, path))
    }
    await cp('.node-version', join(root, '.node-version'))
    await writeFile(
      join(root, 'node_modules/.bin/vite'),
      `const fs = require('node:fs')
       const assets = process.argv[process.argv.indexOf('--outDir') + 1] + '/assets'
       fs.mkdirSync(assets)
       fs.writeFileSync(assets + '/app.js', 'export default "example"')
       fs.writeFileSync(assets + '/app.js.map', '{}')`
    )
    await writeFile(
      join(root, styled),
      JSON.stringify({ fixture: 'test', raw: 100, gzip, ceiling })
    )
    const result = spawnSync('node', [worker, '--update-baseline'], {
      cwd: root,
      encoding: 'utf8',
    })
    return { result, saved: JSON.parse(await readFile(join(root, styled), 'utf8')) }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('P-34 refuses to re-record larger styled-view bytes', async () => {
  const { result, saved } = await updateStyledFixture(1, 200)
  expect(result.status, result.stderr).toBe(1)
  expect(result.stderr).toMatch(/cannot increase/i)
  expect(saved.gzip).toBe(1)
})

test('P-34 preserves an already tight ceiling when recording an improvement', async () => {
  const { result, saved } = await updateStyledFixture(90, 100)
  expect(result.status, result.stderr).toBe(0)
  expect(saved.gzip).toBeLessThan(90)
  expect(saved.ceiling).toBe(100)
})

test('P-34 rejects raised or removed budgets, even when the candidate fits its new limit', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'performance-budgets-budget-policy-'))
  try {
    const base = join(temp, 'base')
    const candidate = join(temp, 'candidate')
    for (const [path, value] of Object.entries(samples)) {
      await mkdir(dirname(join(base, path)), { recursive: true })
      await writeFile(join(base, path), JSON.stringify(value))
    }
    await cp(base, candidate, { recursive: true })
    const gate = 'web-budget-policy'
    await mkdir(join(candidate, 'scripts/gates'), { recursive: true })
    await symlink(
      join(import.meta.dir, gate + '.gate.ts'),
      join(candidate, 'scripts/gates', gate + '.gate.ts')
    )
    const env: NodeJS.ProcessEnv = { ...process.env, PERFORMANCE_BUDGETS_BASE_DIR: base }
    delete env.PERFORMANCE_BUDGETS_BASE_REF
    delete env.GITHUB_ACTIONS
    const run = () => runFixtureGate(candidate, [gate], env)
    await writeFile(
      join(candidate, styled),
      JSON.stringify({ gzip: 31819, ceiling: 31969 })
    )
    const clean = run()
    expect(clean.status, clean.output).toBe(0)
    const candidateRows = {
      [styled]: { gzip: 31820, ceiling: 31971 },
      [starter]: { thresholds: { jsGzip: 1 }, baseline: {} },
      [entries]: { entries: { 'fixture#Button': { gzip: 81, brotli: 60 } } },
      [bands]: { '@thestralui/button': 'heavy' },
      [app]: { libraryGzip: 501, coldGzip: 951 },
      [runtime]: {
        budgets: { mountP95: { baseline: 'PENDING-MEASUREMENT', allowance: 6 } },
      },
    }
    for (const [path, value] of Object.entries(candidateRows))
      await writeFile(join(candidate, path), JSON.stringify(value))
    const result = run()
    expect(result.status, result.output).toBe(1)
    proveGateRejection(gate, clean, result, /31971.*31970/)
    for (const failure of [
      /31971.*31970/,
      /thresholds\/jsGzip: 1 exceeds/,
      /baseline\/vite\/base\/jsGzip: removed/,
      /fixture#Button: 81.*80/,
      /fixture#Text: removed/,
      /15360.*2560/,
      /libraryGzip: 501.*500/,
      /coldGzip: 951.*950/,
      /mountP95\/baseline: pending/,
      /mountP95\/allowance: 6.*5/,
    ])
      expect(result.output).toMatch(failure)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
