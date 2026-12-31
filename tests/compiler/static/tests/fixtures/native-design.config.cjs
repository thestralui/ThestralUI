const { createThestralUI } = require('thestralui/styling')
const { defaultConfig } = require('thestralui/presets/v6')

module.exports = createThestralUI({
  ...defaultConfig,
  settings: { ...defaultConfig.settings, design: { android: 'native' } },
})
