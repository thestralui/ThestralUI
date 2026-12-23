import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

test('an engine-specific failure or missing case fails the browser matrix', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-browser-fixture-'))
  const testApp = join(root, 'code/test-app')
  const name = 'visual-regression-browser'
  const spec = join(testApp, 'tests/behavior.test.ts')
  const config = (omitWebkit = false) => `
    module.exports = {
      testDir: './tests',
      projects: [
        { name: 'default', use: { browserName: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'behavior-webkit', use: { browserName: 'webkit' },
          testIgnore: ${omitWebkit ? "'**/behavior.test.ts'" : '[]'} },
      ],
    }
  `
  const scenario = (seed: boolean) => `
    const { test, expect } = require('@playwright/test')
    test('opens the dialog', async ({ browserName }) => {
      expect(browserName === 'firefox' && ${seed}).toBe(false)
    })
  `
  try {
    await mkdir(join(testApp, 'tests'), { recursive: true })
    await mkdir(join(root, 'scripts/gates'), { recursive: true })
    await symlink(resolve('node_modules'), join(root, 'node_modules'))
    await symlink(
      join(import.meta.dir, name + '.gate.ts'),
      join(root, 'scripts/gates', name + '.gate.ts')
    )
    await writeFile(join(testApp, 'playwright.config.ts'), config())
    await writeFile(spec, scenario(false))

    // These fixtures use only browserName, a string option. They launch no browsers.
    const env = { ...process.env, VISUAL_REGRESSION_CHROMIUM_ONLY: '0' }
    const clean = runFixtureGate(root, [name], env)
    expect(clean.status, clean.output).toBe(0)

    await writeFile(spec, scenario(true))
    const failed = runFixtureGate(root, [name], env)
    expect(failed.status, failed.output).toBe(1)
    proveGateRejection(name, clean, failed, /firefox.*opens the dialog/)
    expect(failed.output).toMatch(/firefox.*opens the dialog/)

    await writeFile(spec, scenario(false))
    await writeFile(join(testApp, 'playwright.config.ts'), config(true))
    const missing = runFixtureGate(root, [name], env)
    expect(missing.status, missing.output).toBe(1)
    expect(missing.output).toMatch(/webkit.*missing.*opens the dialog/i)

    await writeFile(join(testApp, 'playwright.config.ts'), config())
    await writeFile(
      spec,
      scenario(false).replace(
        'expect(browserName ===',
        "require('node:fs').appendFileSync('engines.txt', browserName + '\\n'); expect(browserName ==="
      )
    )
    const restricted = runFixtureGate(root, [name], {
      ...env,
      VISUAL_REGRESSION_CHROMIUM_ONLY: '1',
    })
    expect(await readFile(join(testApp, 'engines.txt'), 'utf8')).toBe('chromium\n')
    expect(restricted.status, restricted.output).toBe(1)
    expect(restricted.output).toContain('PENDING-HOST-RUN')

    await writeFile(
      spec,
      scenario(false).replace(
        'expect(browserName ===',
        "test.skip(browserName === 'webkit'); expect(browserName ==="
      )
    )
    const skipped = runFixtureGate(root, [name], env)
    expect(skipped.status, skipped.output).toBe(1)
    expect(skipped.output).toMatch(/webkit.*opens the dialog.*skipped/i)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 60000)
