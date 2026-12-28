// force single worker always - multiple simulators cause resource exhaustion
// and macOS doesn't properly clean them up between runs
const maxWorkers = 1

/** @type {import('@jest/types').Config.InitialOptions} */
module.exports = {
  rootDir: '../../../apps/harness',
  // Crawl just this suite. Keep the harness root for the Expo Babel configuration.
  roots: [__dirname],
  testMatch: [
    `${__dirname}/**/*.test.ts`,
    ...(process.env.NATIVE_CROSS_PLATFORM_JOURNEY
      ? [`${__dirname}/*.native-cross-platform.ts`]
      : []),
  ],
  testTimeout: 180000, // 3 minutes for CI environments with slow emulators
  maxWorkers,
  globalSetup: require.resolve('./globalSetup.js'),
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
  setupFilesAfterEnv: [require.resolve('./jest.setup.ts')],
  verbose: true,
  // watchman daemon disabled - jest must use node fallback watcher
  watchman: false,
  haste: { forceNodeFilesystemAPI: true },
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
}
