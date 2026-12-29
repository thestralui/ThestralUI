import { nativeHost } from '@thestralui/native/rendering/primitives.native'
import { systemColors } from '@thestralui/native/styling/system-colors'
import {
  getNativeCapabilities,
  nativeControlFailure,
} from '../constants/controlCapabilities'

// Apps read these tokens while constructing the config, before host bindings exist.
export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColors(
    scheme,
    (name) => nativeHost.PlatformColor(name),
    getNativeCapabilities(),
    nativeControlFailure
  )
}
