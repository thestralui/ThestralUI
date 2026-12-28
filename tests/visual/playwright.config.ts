import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'
import { engines } from './matrix'

const port = process.env.PORT || '19010'
const sharedApp = process.env.TEST_INTEGRITY_TEST_APP_ORIGIN
const baseURL = sharedApp || `http://localhost:${port}`
const browserNames =
  process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1' ? (['chromium'] as const) : engines

export default defineConfig({
  testDir: '.',
  testMatch: 'families.visual.spec.ts',
  outputDir: '../../apps/harness/test-results/visual-regression',
  snapshotPathTemplate: '{testDir}/baselines/{platform}/{projectName}/{arg}{ext}',
  updateSnapshots: 'none',
  fullyParallel: true,
  workers: 3,
  expect: {
    toHaveScreenshot: { animations: 'disabled', scale: 'css', maxDiffPixelRatio: 0.001 },
  },
  use: {
    baseURL,
    headless: true,
    deviceScaleFactor: 1,
    contextOptions: { reducedMotion: 'reduce' },
    locale: 'en-US',
    timezoneId: 'UTC',
  },
  projects: browserNames.map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: sharedApp
    ? undefined
    : {
        cwd: resolve(__dirname, '../../apps/harness'),
        command: 'bun run start:web',
        env: { PORT: port },
        url: baseURL,
        reuseExistingServer: process.env.REUSE_SERVER === '1',
        timeout: 120_000,
      },
})
