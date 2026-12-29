const { createThestralUI } = require('thestralui/styling')
const { defaultConfig } = require('thestralui/presets/v6')

module.exports = createThestralUI({
  ...defaultConfig,
  themes: {
    dark: {
      ...defaultConfig.themes.dark,
      optionalColor: '#123456',
    },
    light: defaultConfig.themes.light,
  },
})
