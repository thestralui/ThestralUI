import { defineConfig } from '@playwright/test'

const preparedPort = process.env.TEST_INTEGRITY_DOCS_PORT
const isDocsPort = (value: number) =>
  Number.isInteger(value) && value >= 19650 && value <= 19699
let port = Number(preparedPort || process.env.PORT || 19651)
// A self-hosted listener can reserve a PORT outside the docs range for other fixtures.
if (
  !preparedPort &&
  process.env.RUNNER_ENVIRONMENT === 'self-hosted' &&
  !isDocsPort(port)
)
  port = 19651
if (!isDocsPort(port)) throw Error('Use a port between 19650 and 19699.')
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testMatch: 'browser.test.ts',
  use: { baseURL },
  webServer: {
    command: 'bun run dev',
    env: { PORT: String(port) },
    url: baseURL,
    reuseExistingServer: Boolean(preparedPort),
    timeout: 180_000,
  },
})
