const { createFont, createThestralUI } = require('@thestralui/core')
const { defaultConfig } = require('@thestralui/config/v6')

module.exports = createThestralUI({
  ...defaultConfig,
  fonts: {
    ...defaultConfig.fonts,
    editor: createFont({
      family: 'system-ui, sans-serif',
      size: { 1: 14 },
      face: { 700: { normal: 'Editor-Bold', italic: 'System' } },
    }),
  },
})
