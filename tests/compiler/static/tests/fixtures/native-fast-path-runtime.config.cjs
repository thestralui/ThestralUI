const { getDefaultThestralUIConfig } = require('@thestralui/config-default')
const { createThestralUI } = require('@thestralui/core')

module.exports = createThestralUI(getDefaultThestralUIConfig('native'))
