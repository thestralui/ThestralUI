// force single worker always - multiple simulators cause resource exhaustion
// and macOS doesn't properly clean them up between runs
const maxWorkers = 1

/** @type {import('@jest/types').Config.InitialOptions} */
module.exports = {
  rootDir: '..',
  // scope the haste-map crawl to e2e/ only. the detox tests import from e2e/ and
  // resolve `detox` via node resolution, so nothing outside e2e needs to be in the
  // haste map; keeps the crawl off the package + node_modules.
  roots: ['<rootDir>/e2e'],
  testMatch: [
    '<rootDir>/e2e/**/*.test.ts',
    ...(process.env.NATIVE_CROSS_PLATFORM_JOURNEY
      ? ['<rootDir>/e2e/*.native-cross-platform.ts']
      : []),
  ],
  testTimeout: 180000, // 3 minutes for CI environments with slow emulators
  maxWorkers,
  globalSetup: '<rootDir>/e2e/globalSetup.js',
  globalTeardown: 'detox/runners/jest/globalTeardown',
  reporters: [
    'detox/runners/jest/reporter',
    ...(process.env.TEST_INTEGRITY_DETOX_REPORT
      ? [
          [
            'jest-junit',
            {
              outputFile: process.env.TEST_INTEGRITY_DETOX_REPORT + '.xml',
              ancestorSeparator: ' > ',
              titleTemplate: ({ classname, title }) =>
                [classname, title].filter(Boolean).join(' > '),
              addFileAttribute: 'true',
            },
          ],
        ]
      : []),
  ],
  testEnvironment: 'detox/runners/jest/testEnvironment',
  setupFilesAfterEnv: ['<rootDir>/e2e/jest.setup.ts'],
  verbose: true,
  // watchman daemon disabled - jest must use node fallback watcher
  watchman: false,
  haste: { forceNodeFilesystemAPI: true },
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
}
