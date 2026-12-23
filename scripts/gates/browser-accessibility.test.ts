import { expect, test } from 'bun:test'
import { proveGateRejection } from './self-test'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fingerprint } from '../lib/exceptions'

test('a new browser finding fails the gate runner CLI with its engine and target', async () => {
  const repo = resolve(import.meta.dir, '../..')
  const root = await mkdtemp(join(tmpdir(), 'a11y-device-targets-gate-self-test-'))
  const app = join(root, 'code/test-app')
  const gates = join(root, 'scripts/gates')
  const gate = 'browser-accessibility'
  try {
    await mkdir(app, { recursive: true })
    await mkdir(gates, { recursive: true })
    await symlink(join(repo, 'node_modules'), join(root, 'node_modules'), 'dir')
    await symlink(
      join(import.meta.dir, gate + '.gate.ts'),
      join(gates, gate + '.gate.ts')
    )
    await writeFile(
      join(app, 'package.json'),
      JSON.stringify({ scripts: { 'test:a11y': 'playwright test' } })
    )
    await writeFile(
      join(app, 'playwright.config.ts'),
      "export default {projects:[{name:'chromium'}]}"
    )
    const reporter = join(repo, 'code/test-app/tests/a11y/findings.ts')
    await writeFile(
      join(app, 'fixture.spec.ts'),
      `
      import { test } from '@playwright/test'
      import { readFileSync } from 'node:fs'
      import { reportFindings } from ${JSON.stringify(reporter)}
      test('report observed findings', async () => {
        await reportFindings(JSON.parse(readFileSync('measurements.json', 'utf8')))
      })
    `
    )
    const run = () =>
      spawnSync(process.execPath, [join(import.meta.dir, 'run.ts'), gate], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, A11Y_PROJECT: 'chromium' },
      })
    const measurements = join(app, 'measurements.json')
    await writeFile(measurements, '[]')
    const clean = run()
    expect(clean.status, clean.stdout + clean.stderr).toBe(0)
    await writeFile(
      measurements,
      JSON.stringify([
        { path: 'fixture.html', rule: 'axe/button-name', snippet: '#save' },
      ])
    )
    const seeded = run()
    expect(seeded.status, seeded.stdout + seeded.stderr).toBe(1)
    expect(seeded.stderr).toContain('new fixture.html [axe/button-name] chromium | #save')
    proveGateRejection(
      gate,
      { status: clean.status, output: clean.stdout + clean.stderr },
      { status: seeded.status, output: seeded.stdout + seeded.stderr },
      /new fixture.html \[axe\/button-name\] chromium \| #save/
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 60_000)

test('a reviewed baseline admits only its own findings; a new finding still fails', async () => {
  const repo = resolve(import.meta.dir, '../..')
  const root = await mkdtemp(join(tmpdir(), 'a11y-device-targets-gate-baseline-test-'))
  const app = join(root, 'code/test-app')
  const gates = join(root, 'scripts/gates')
  const gate = 'browser-accessibility'
  try {
    await mkdir(app, { recursive: true })
    await mkdir(gates, { recursive: true })
    await mkdir(join(root, 'gates/baselines'), { recursive: true })
    await symlink(join(repo, 'node_modules'), join(root, 'node_modules'), 'dir')
    await symlink(
      join(import.meta.dir, gate + '.gate.ts'),
      join(gates, gate + '.gate.ts')
    )
    await writeFile(
      join(app, 'package.json'),
      JSON.stringify({ scripts: { 'test:a11y': 'playwright test' } })
    )
    await writeFile(
      join(app, 'playwright.config.ts'),
      "export default {projects:[{name:'chromium'}]}"
    )
    const reporter = join(repo, 'code/test-app/tests/a11y/findings.ts')
    await writeFile(
      join(app, 'fixture.spec.ts'),
      `
      import { test } from '@playwright/test'
      import { readFileSync } from 'node:fs'
      import { reportFindings } from ${JSON.stringify(reporter)}
      test('report observed findings', async () => {
        await reportFindings(JSON.parse(readFileSync('measurements.json', 'utf8')))
      })
    `
    )
    const known = { path: 'fixture.html', rule: 'axe/color-contrast', snippet: '#muted' }
    await writeFile(
      join(root, 'gates/baselines', gate + '.json'),
      JSON.stringify({
        entries: [
          {
            fingerprint: fingerprint({ ...known, snippet: 'chromium | #muted' }, 1),
            path: known.path,
            rule: known.rule,
            owner: 'thestral-ui',
            reason: 'reviewed fixture finding',
            expires: '2027-03-01',
          },
        ],
      })
    )
    const run = () =>
      spawnSync(process.execPath, [join(import.meta.dir, 'run.ts'), gate], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, A11Y_PROJECT: 'chromium' },
      })
    const measurements = join(app, 'measurements.json')
    await writeFile(measurements, JSON.stringify([known]))
    const reviewed = run()
    expect(reviewed.status, reviewed.stdout + reviewed.stderr).toBe(0)
    await writeFile(
      measurements,
      JSON.stringify([
        known,
        { path: 'fixture.html', rule: 'axe/button-name', snippet: '#save' },
      ])
    )
    const seeded = run()
    expect(seeded.status, seeded.stdout + seeded.stderr).toBe(1)
    expect(seeded.stderr).toContain('new fixture.html [axe/button-name] chromium | #save')
    expect(seeded.stderr).not.toContain('#muted')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 60_000)
