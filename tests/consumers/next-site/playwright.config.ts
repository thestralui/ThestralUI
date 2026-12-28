import { type PlaywrightTestConfig } from '@playwright/test'

const isProd = process.env.RUN_ENV === 'production'
const port = isProd ? 3333 : Number(process.env.PORT || 5005)
const domain = `http://localhost:${port}`

const config: PlaywrightTestConfig = {
  forbidOnly: !!process.env.CI,
  fullyParallel: false,
  testDir: 'tests/e2e',
  webServer: {
    command: isProd
      ? 'bun run next:start'
      : process.env.CI
        ? 'bash scripts/serve-browser-fixture.sh'
        : 'bun run dev',
    port: port,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: domain,
  },
  timeout: process.env.CI ? 120_000 : 60_000,
}

export default config
