import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const port = process.env.PORT || '19710'
const baseURL = `http://localhost:${port}`
const browsers = ['chromium', 'firefox', 'webkit'] as const

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.a11y.tsx',
  projects: browsers.map((browserName) => ({
    name: browserName,
    use: { browserName },
    metadata: { animationDriver: 'css' },
  })),
  use: { baseURL, headless: true, viewport: { width: 1280, height: 900 } },
  webServer: {
    cwd: resolve(__dirname, '../../apps/harness'),
    command: `PORT=${port} bun run start:web`,
    // Native file watchers exhaust the macOS descriptor limit on this workspace.
    env: process.platform === 'darwin' ? { WATCHPACK_POLLING: '2000' } : {},
    url: baseURL,
    reuseExistingServer: process.env.REUSE_SERVER === '1',
    timeout: 120_000,
  },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  maxFailures: 1,
  retries: 0,
  reporter: 'line',
})
