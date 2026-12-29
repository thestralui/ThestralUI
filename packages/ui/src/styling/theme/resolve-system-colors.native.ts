import { PlatformColor } from '../../styling/ports/native-host'
import {
  getNativeCapabilities,
  nativeControlFailure,
} from '../../runtime/ports/control-mode'
import { systemColors } from '../../runtime/ports/system-colors'

export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColors(
    scheme,
    (name) => PlatformColor(name),
    getNativeCapabilities(),
    nativeControlFailure
  )
}
