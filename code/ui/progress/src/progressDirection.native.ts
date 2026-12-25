import { I18nManager, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'

export function progressDirection(direction: unknown, style: unknown) {
  const dir = direction ?? StyleSheet.flatten(style as StyleProp<ViewStyle>)?.direction
  return dir === 'rtl' || (dir !== 'ltr' && I18nManager?.isRTL) ? 'rtl' : 'ltr'
}
