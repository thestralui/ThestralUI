import { resolve } from 'node:path'
import { defineConfig, devices } from '@playwright/test'
import { ANIMATION_DRIVERS } from './test-utils'

const port = process.env.PORT || '9000'
const sharedApp = process.env.TEST_INTEGRITY_TEST_APP_ORIGIN
const browserChannel = process.env.PLAYWRIGHT_CHANNEL
const chromiumUse = {
  channel: browserChannel || 'chromium',
  launchOptions:
    process.platform === 'darwin' ? { args: ['--use-angle=metal'] } : undefined,
}

// Support both single-driver mode (via env var) and multi-driver parallel mode
const singleDriver = process.env.THESTRALUI_TEST_ANIMATION_DRIVER
const drivers = singleDriver ? [singleDriver] : [...ANIMATION_DRIVERS]

/**
 * Test organization:
 * - *.animated.test.ts - Animation-dependent tests, run with ALL animation drivers
 * - *.test.ts (non-animated) - Style/functional tests, run ONCE with default driver
 *
 * This significantly speeds up the test suite since most tests don't need
 * to run three times across all web animation drivers.
 */
export default defineConfig({
  testDir: '.',
  reporter: [['list']],
  globalSetup: process.env.VISUAL_REGRESSION_BROWSER_GATE
    ? require.resolve('./browser-matrix-setup')
    : undefined,

  use: {
    headless: true,
    // Base URL to use in actions like `await page.goto('/')`.
    baseURL: sharedApp || `http://localhost:${port}`,
    // Larger viewport to prevent popover positioning issues
    viewport: { width: 1920, height: 1080 },
  },

  projects: [
    // Use the CSS driver for the same behavior and accessibility roster in all engines.
    {
      name: 'default',
      testIgnore: '**/*.animated.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
      ...(browserChannel && { use: chromiumUse }),
    },
    ...(['firefox', 'webkit'] as const).map((browserName) => ({
      name: browserName === 'webkit' ? 'behavior-webkit' : browserName,
      use: { browserName },
      testIgnore: '**/*.animated.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
    })),
    // WebKit project scoped to RemoveScroll tests (scroll restoration)
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: '**/RemoveScroll.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
    },
    // the program block encoding rests on equal specificity through `:where()`
    // and source order deciding the cascade. That was only ever validated in
    // Chromium, and it is exactly the kind of thing a second engine can differ
    // on, so the program tests run under WebKit too.
    {
      name: 'webkit-programs',
      use: { ...devices['Desktop Safari'] },
      testMatch: '**/{ProgramCascade,ProgramBlockDelivery}.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
    },
    {
      name: 'webkit-select-native',
      use: { ...devices['Desktop Safari'] },
      testMatch: '**/SelectMultipleNativeWeb.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
    },
    // mobile WebKit (Safari engine + touch) for sheet keyboard/gesture tests —
    // chromium's touch/scroll/rubber-band behavior differs from iOS Safari
    {
      name: 'webkit-sheet',
      use: { browserName: 'webkit' },
      testMatch: '**/SheetWebKeyboard*.test.{ts,tsx}',
      metadata: { animationDriver: 'css' },
    },
    // animated tests run with all web animation drivers
    ...drivers.map((driver) => ({
      name: `animated-${driver}`,
      testMatch: '**/*.animated.test.{ts,tsx}',
      use: chromiumUse,
      metadata: { animationDriver: driver },
    })),
  ],

  // Run your local dev server before starting the tests.
  // When run-tests-parallel.ts manages the server, REUSE_SERVER is set to skip launching another.
  webServer: sharedApp
    ? undefined
    : {
        cwd: resolve(__dirname, '../../apps/harness'),
        command: `PORT=${port} bun run start:web`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !!process.env.REUSE_SERVER,
        timeout: 120_000, // give webpack more time to start
      },

  fullyParallel: true,
  // WEB_TEST_WORKERS lets a large machine run more pages at once than a hosted CI runner.
  workers: Number(process.env.WEB_TEST_WORKERS) || (process.env.CI ? 2 : 4),
  retries: 0,
  failOnFlakyTests: true,
  forbidOnly: !!process.env.CI,

  timeout: 50_000,
})
