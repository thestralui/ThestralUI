import { PlatformColor } from 'react-native'
import { getNativeCapabilities, nativeControlFailure } from '@thestralui/constants'
import { systemColors } from './semanticColors'

export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColors(
    scheme,
    (name) => PlatformColor(name),
    getNativeCapabilities(),
    nativeControlFailure
  )
}
