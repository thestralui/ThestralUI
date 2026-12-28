import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:19750'

export default defineConfig({
  testDir: './tests',
  use: { baseURL, browserName: 'chromium', headless: true, colorScheme: 'light' },
  webServer: {
    command: 'bun run start',
    url: baseURL,
  },
})
