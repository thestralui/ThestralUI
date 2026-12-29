const { createThestralUI } = require('thestralui/styling')

const { defaultConfig } = require('thestralui/presets/v6')
const { animations } = require('thestralui/animations/css')

module.exports = createThestralUI({
  ...defaultConfig,
  animations,
  tokens: {
    ...defaultConfig.tokens,
    color: {
      // an invalid identifier color token (with hyphen) covers the fix for #3737
      'invalid-identifier': 'rgba(255,255,255,0)',
    },
  },
})
