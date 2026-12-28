const { createThestralUI } = require('@thestralui/core')
const { defaultConfig } = require('@thestralui/config/v6')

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
