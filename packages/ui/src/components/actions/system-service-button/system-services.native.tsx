import { nativeControlView } from '../../../runtime/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { createSystemServices } from '../../../runtime/ports/device-services'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { StyleSheet } from '../../../runtime/ports/native-host'
import type { SystemServiceButtonProps } from './system-service-types'
export { Map } from '../../media/map/map.parts.native'
export { LivePhoto } from '../../media/live-photo/live-photo.parts.native'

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

export const {
  signInWithApple,
  addWalletPass,
  chooseLivePhoto,
  canMakeApplePayment,
  authorizeApplePayment,
} = createSystemServices(services)
