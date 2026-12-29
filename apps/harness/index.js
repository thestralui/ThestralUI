import './src/thestralui.config'
import {
  setupBurnt,
  setupExpoUIMenu,
  setupSafeArea,
  setupTeleport,
} from 'thestralui/native'
import { setupGestureHandler } from 'thestralui/gesture-handler'
import { registerRootComponent } from 'expo'

setupExpoUIMenu()
setupTeleport()
setupGestureHandler()
setupSafeArea()
setupBurnt()
registerRootComponent(require('./src/App').default)
