module.exports = {
  ...require('../../e2e/jest.config'),
  rootDir: '../..',
  roots: ['<rootDir>/visual/native'],
  testMatch: [
    process.env.NATIVE_VISUAL_SET === 'wiring'
      ? '<rootDir>/visual/native/wiring.visual.ts'
      : process.env.NATIVE_VISUAL_SET === 'components'
        ? '<rootDir>/visual/native/components.visual.ts'
        : process.env.NATIVE_VISUAL_SET === 'native'
          ? '<rootDir>/visual/native/controls.visual.ts'
          : '<rootDir>/visual/native/capture.visual.ts',
  ],
  globalSetup: 'detox/runners/jest/globalSetup',
}
