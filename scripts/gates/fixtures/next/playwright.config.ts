import { defineConfig } from '@playwright/test'

const port = Number(process.env.VISUAL_REGRESSION_NEXT_PORT ?? 17849)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  outputDir: './test-results',
  testDir: './tests',
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: { baseURL, browserName: 'chromium', headless: true },
  projects: [
    { name: 'production', testMatch: /production\.spec\.js/ },
    {
      name: 'initial-html',
      testMatch: /initial-html\.spec\.js/,
      use: { javaScriptEnabled: false },
    },
  ],
  webServer: {
    cwd: process.env.TEST_INTEGRITY_NEXT_BUILD_DIR,
    command: `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${port}`,
    url: baseURL + '/framework',
    reuseExistingServer: false,
  },
})
