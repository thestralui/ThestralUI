require('../src/thestralui.config')
const { AppRegistry } = require('react-native')
AppRegistry.registerComponent(
  'AndroidFrameFixture',
  () => require('./FrameFixture').default
)
