const { getDefaultConfig } = require('expo/metro-config')
const { withThestralUI } = require('@thestralui/metro-plugin')

const config = getDefaultConfig(__dirname)

// rn 0.87 publishes polyfills through its package instead of rn-get-polyfills.
config.serializer.getPolyfills = ({ platform }) =>
  platform ? require('@react-native/js-polyfills')() : []

module.exports = withThestralUI(config, {
  components: [
    'thestralui',
    '@thestralui/select',
    '@thestralui/sheet',
    '@thestralui/tailwind',
  ],
  config: './thestralui.config.ts',
})
