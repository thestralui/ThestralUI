import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: 'bun server.tsx',
    env: { NODE_ENV: 'production' },
    wait: { stdout: /Hydration server on port (?<hydration_port>\d+)/ },
  },
})
