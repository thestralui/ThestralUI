const { createFont, createThestralUI } = require('thestralui/styling')
const { defaultConfig } = require('thestralui/presets/v6')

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
