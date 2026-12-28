import './src/thestralui.config'
import '@thestralui/native/setup-expo-ui-menu'
import '@thestralui/native/setup-teleport'
import '@thestralui/native/setup-gesture-handler'
import '@thestralui/native/setup-keyboard-controller'
import '@thestralui/native/setup-safe-area'
import '@thestralui/native/setup-burnt'
import { registerRootComponent } from 'expo'

registerRootComponent(require('./src/App').default)
