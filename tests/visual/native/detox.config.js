const serial = process.env.NATIVE_VISUAL_DEVICE
const ios = process.env.NATIVE_VISUAL_CONFIG !== 'android'
// Validate before Detox can unlock or install on an attached device.
const port = process.env.NATIVE_VISUAL_ANDROID_PORT ?? '5726'
const valid = ios
  ? /^[A-F0-9-]{36}$/i.test(serial)
  : /^57[0-9][02468]$/.test(port) && serial === `emulator-${port}`
if (!valid) {
  throw Error('Run via visual:native:ios, visual:native:android or visual:native:update')
}
const base = require('../../e2e/native/.detoxrc')

module.exports = {
  testRunner: {
    ...base.testRunner,
    args: {
      $0: 'jest',
      config: '../../tests/visual/native/jest.config.js',
      maxWorkers: 1,
    },
  },
  artifacts: {
    plugins: { screenshot: 'manual', uiHierarchy: 'enabled' },
    rootDir: './test-results/native-visual/detox',
  },
  apps: {
    phone: ios
      ? base.apps['ios.debug']
      : {
          ...base.apps['android.debug'],
          binaryPath:
            process.env.DETOX_ANDROID_APP_PATH || base.apps['android.debug'].binaryPath,
          testBinaryPath:
            process.env.DETOX_ANDROID_TEST_PATH ||
            base.apps['android.debug'].testBinaryPath,
        },
  },
  devices: {
    phone: ios
      ? { type: 'ios.simulator', device: { id: serial }, headless: true }
      : { type: 'android.attached', device: { adbName: `^${serial}$` } },
  },
  configurations: { visual: { device: 'phone', app: 'phone' } },
}
