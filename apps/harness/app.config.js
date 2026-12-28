module.exports = ({ config }) => {
  // The native-cross-platform workflow exercises React Native's experimental accessibility ordering on device.
  if (process.env.NATIVE_CROSS_PLATFORM_LANE !== 'ios') return config
  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
        ? [plugin[0], { ...plugin[1], reactNativeReleaseLevel: 'canary' }]
        : plugin
    ),
  }
}
