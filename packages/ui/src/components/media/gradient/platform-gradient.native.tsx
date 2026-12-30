import { nativeControlView } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { processColor } from '../../../styling/ports/native-host'

import { createGradient } from '../../../runtime/ports/gradient'

type Gradient = ReturnType<typeof createGradient>
let gradient: Gradient | undefined
export const platformGradient: Gradient = (...args) => {
  gradient ??= createGradient(
    nativeControlView('Gradient'),
    () => !!getNativeCapabilities().modules.ThestralComponents?.linearBrush,
    (color) => processColor(color)
  )
  return gradient(...args)
}
