import { defineConfig } from '@playwright/test'

export default defineConfig({
  forbidOnly: !!process.env.CI,
  testDir: './tests',
  testMatch: /\.integration\.test\.ts$/,
  timeout: 30000,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3456',
    headless: true,
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'bun tests/fixture.ts',
        gracefulShutdown: { signal: 'SIGTERM', timeout: 10000 },
        port: 3456,
        reuseExistingServer: true,
        timeout: 120000,
      },
})
