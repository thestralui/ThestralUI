import { nativeControlView } from '@thestralui/native'
import { getNativeCapabilities } from '@thestralui/web'
import { processColor } from 'react-native'

import { createGradient } from './gradientHost'

export const platformGradient = createGradient(
  nativeControlView('Gradient'),
  () => !!getNativeCapabilities().modules.ThestralComponents?.linearBrush,
  (color) => processColor(color)
)
