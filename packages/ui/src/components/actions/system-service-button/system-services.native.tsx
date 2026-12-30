import { nativeControlView, controlHost } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { createSystemServices } from '../../../runtime/ports/device-services'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { StyleSheet } from '../../../styling/ports/native-host'
import type { SystemServiceButtonProps } from './system-service-types'
import { createSystemMap } from '../../media/map/map.parts.native'
import { createLivePhoto } from '../../media/live-photo/live-photo.parts.native'

import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'

export const Map = createSystemMap(
  nativeControlView('Map'),
  isAndroid,
  useThemeScheme,
  useMessages
)
export const LivePhoto = createLivePhoto(
  nativeControlView('LivePhoto'),
  View,
  isAndroid,
  () => controlHost('LivePhoto')
)
function services() {
  return getNativeCapabilities().modules.ThestralPlaces
}
const ButtonHost = nativeControlView('SystemServiceButton')
export function SystemServiceButton({
  kind,
  testID,
  onPress,
  disabled = false,
  style,
}: SystemServiceButtonProps) {
  const appearance = useThemeScheme()
  const height = StyleSheet.flatten(style)?.height
  return (
    <ButtonHost
      kind={kind}
      preferredHeight={typeof height === 'number' ? height : undefined}
      enabled={!disabled}
      identifier={testID}
      {...(isAndroid && { appearance })}
      style={[isAndroid && { alignSelf: 'stretch', minHeight: 48 }, style]}
      onActivate={disabled ? undefined : onPress}
    />
  )
}

type Handlers = ReturnType<typeof createSystemServices>
let active: Handlers | undefined
function systemServices(): Handlers {
  return (active ??= createSystemServices(services))
}

export const signInWithApple: Handlers['signInWithApple'] = (...args) =>
  systemServices().signInWithApple(...args)
export const addWalletPass: Handlers['addWalletPass'] = (...args) =>
  systemServices().addWalletPass(...args)
export const chooseLivePhoto: Handlers['chooseLivePhoto'] = (...args) =>
  systemServices().chooseLivePhoto(...args)
export const canMakeApplePayment: Handlers['canMakeApplePayment'] = (...args) =>
  systemServices().canMakeApplePayment(...args)
export const authorizeApplePayment: Handlers['authorizeApplePayment'] = (...args) =>
  systemServices().authorizeApplePayment(...args)
