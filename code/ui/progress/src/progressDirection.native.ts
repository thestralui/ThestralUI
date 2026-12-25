import { I18nManager, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'

export function useProgressDirection<T>(direction: unknown, style: unknown, trackRef: T) {
  const dir = direction ?? StyleSheet.flatten(style as StyleProp<ViewStyle>)?.direction
  const rtl = dir === 'rtl' || (dir !== 'ltr' && I18nManager?.isRTL)
  return { direction: rtl ? ('rtl' as const) : ('ltr' as const), trackRef }
}
