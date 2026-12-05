module.exports = ({ config }) => {
  // W12 exercises React Native's experimental accessibility ordering on device.
  if (process.env.W12_LANE !== 'ios') return config
  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
        ? [plugin[0], { ...plugin[1], reactNativeReleaseLevel: 'canary' }]
        : plugin
    ),
  }
}
