import { defineConfig } from '@playwright/test'
import testApp from './playwright.config'

export default defineConfig({
  ...testApp,
  testDir: '../..',
  testMatch: [
    '**/code/test-app/tests/ComponentFixtures.test.tsx',
    '**/code/test-app/tests/CombinedFormScreen.test.tsx',
    '**/code/test-app/tests/a11y/CombinedFormReflow.a11y.tsx',
    '**/scripts/gates/i18n/CombinedFormReflow.spec.ts',
  ],
  retries: 0,
  use: { ...testApp.use, headless: true },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
})
