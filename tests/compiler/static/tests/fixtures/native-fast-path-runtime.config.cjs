const { getDefaultThestralUIConfig } = require('@thestralui/test-config')
const { createThestralUI } = require('thestralui/styling')

module.exports = createThestralUI(getDefaultThestralUIConfig('native'))
