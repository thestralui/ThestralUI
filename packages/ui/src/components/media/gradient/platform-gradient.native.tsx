import { nativeControlView } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { processColor } from '../../../styling/ports/native-host'

import { createGradient } from '../../../runtime/ports/gradient'

export const platformGradient = createGradient(
  nativeControlView('Gradient'),
  () => !!getNativeCapabilities().modules.ThestralComponents?.linearBrush,
  (color) => processColor(color)
)
