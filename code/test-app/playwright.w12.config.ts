import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const port = 9792
const browsers =
  process.env.W12_HOST_BROWSERS === '1' ? ['chromium', 'firefox', 'webkit'] : ['chromium']
export default defineConfig({
  testDir: './tests',
  testMatch: 'W12Scenarios.test.tsx',
  outputDir: join(tmpdir(), 'thestralui-w12-playwright'),
  projects: browsers.map((name) => ({
    name,
    use: { browserName: name as 'chromium' | 'firefox' | 'webkit' },
  })),
  use: { baseURL: 'http://127.0.0.1:' + port, headless: true },
  workers: process.env.CI ? 1 : 2,
  retries: 0,
  webServer: {
    command: `PORT=${port} bun run ${process.env.CI ? 'start:web:prod' : 'start:web'} --no-compress`,
    env: {
      W12_LANE: 'web',
      ...(process.env.CI && { DISABLE_EXTRACTION: 'true', TEST_APP_LIVE_EDITING: '0' }),
    },
    url: 'http://127.0.0.1:' + port,
    timeout: 120_000,
    reuseExistingServer: false,
  },
})
