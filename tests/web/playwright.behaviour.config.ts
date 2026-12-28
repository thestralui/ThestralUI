import { defineConfig } from '@playwright/test'
import testApp from './playwright.config'

export default defineConfig({
  ...testApp,
  testDir: '../..',
  testMatch: [
    '**/tests/web/ComponentFixtures.test.tsx',
    '**/tests/web/CombinedFormScreen.test.tsx',
    '**/tests/a11y/CombinedFormReflow.a11y.tsx',
    '**/repo/ci/probes/i18n/CombinedFormReflow.spec.ts',
  ],
  retries: 0,
  use: { ...testApp.use, headless: true },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
})
