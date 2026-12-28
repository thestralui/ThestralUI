module.exports = {
  ...require('../../e2e/native/jest.config'),
  roots: [__dirname],
  testMatch: [
    process.env.NATIVE_VISUAL_SET === 'wiring'
      ? `${__dirname}/wiring.visual.ts`
      : process.env.NATIVE_VISUAL_SET === 'components'
        ? `${__dirname}/components.visual.ts`
        : process.env.NATIVE_VISUAL_SET === 'native'
          ? `${__dirname}/controls.visual.ts`
          : `${__dirname}/capture.visual.ts`,
  ],
  globalSetup: 'detox/runners/jest/globalSetup',
}
