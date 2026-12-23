import { expect, test } from 'bun:test'
import { link, mkdir, mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { proveGateRejection, runFixtureGate } from '../../../scripts/gates/self-test'
import { compareScreenshots } from '../../../scripts/gates/visual-regression.gate'
import { engines, families, schemes, viewports } from './matrix'

test('a missing engine baseline and a seeded pixel change fail the visual checks', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-visual-self-test-'))
  const visual = join(root, 'code/test-app/visual')
  const baselines = join(visual, 'baselines/darwin')
  const gate = 'visual-regression'
  try {
    await mkdir(join(root, 'scripts/gates'), { recursive: true })
    await symlink(
      resolve(import.meta.dir, '../../../scripts/gates/', gate + '.gate.ts'),
      join(root, 'scripts/gates/', gate + '.gate.ts')
    )
    await symlink(
      resolve(import.meta.dir, '../../../node_modules'),
      join(root, 'node_modules')
    )
    await mkdir(visual, { recursive: true })

    // Use temporary same-sized tiles to exercise the installed Playwright PNG comparator.
    const tile = new PNG({ width: 8, height: 8 })
    tile.data.fill(255)
    const actual = join(visual, 'actual.png')
    await writeFile(actual, PNG.sync.write(tile))
    await writeFile(join(visual, 'expected.png'), PNG.sync.write(tile))
    await writeFile(
      join(visual, 'playwright.config.ts'),
      `
      export default {
        testDir: '.', snapshotPathTemplate: '{testDir}/{arg}{ext}',
        projects: [{ name: 'chromium', use: { headless: true, browserName: 'chromium' } }]
      }
    `
    )
    await writeFile(
      join(visual, 'probe.spec.ts'),
      `
      import { test, expect } from '@playwright/test'
      import { readFileSync } from 'node:fs'
      import { join } from 'node:path'
      test('pixel probe', () => {
        expect(readFileSync(join(__dirname, 'actual.png'))).toMatchSnapshot('expected.png', { maxDiffPixelRatio: 0.001 })
      })
    `
    )
    for (const [size, { width, height }] of Object.entries(viewports)) {
      const fixture = join(visual, size + '.png')
      await writeFile(fixture, PNG.sync.write(new PNG({ width, height })))
      for (const engine of engines) {
        await mkdir(join(baselines, engine), { recursive: true })
        for (const family of Object.keys(families)) {
          for (const scheme of schemes) {
            await link(
              fixture,
              join(baselines, engine, `${family}-${scheme}-${size}.png`)
            )
          }
        }
      }
    }
    // This temporary spec compares byte buffers and requests no browser fixture.
    const clean = runFixtureGate(root, [gate], {
      ...process.env,
      VISUAL_REGRESSION_CHROMIUM_ONLY: '0',
    })
    expect(clean.status, clean.output).toBe(0)
    const limited = runFixtureGate(root, [gate], {
      ...process.env,
      VISUAL_REGRESSION_CHROMIUM_ONLY: '1',
    })
    expect(limited.status, limited.output).toBe(1)
    expect(limited.output).toContain('PENDING-HOST-RUN')
    compareScreenshots(root)
    for (let i = 0; i < tile.data.length; i += 4) tile.data[i] = 0
    await writeFile(actual, PNG.sync.write(tile))
    expect(() => compareScreenshots(root)).toThrow()
    const artifacts = await readdir(join(root, 'test-results'), { recursive: true })
    expect(artifacts.some((name) => name.endsWith('-diff.png'))).toBe(true)

    await rm(join(baselines, 'webkit/Button-dark-phone.png'))
    const missing = runFixtureGate(root, [gate])
    expect(missing.status, missing.output).toBe(1)
    proveGateRejection(gate, clean, missing, /Missing webkit\/Button-dark-phone\.png/)
    expect(missing.output).toContain('Missing webkit/Button-dark-phone.png')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 60_000)
