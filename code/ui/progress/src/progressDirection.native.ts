import { I18nManager, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'

export function useProgressDirection<T>(direction: unknown, style: unknown, trackRef: T) {
  return {
    trackRef,
    // System controls handle their own layout. Resolve the JavaScript
    // direction only when the drawn track needs a transform.
    get direction(): 'rtl' | 'ltr' {
      const dir =
        direction ?? StyleSheet.flatten(style as StyleProp<ViewStyle>)?.direction
      return dir === 'rtl' || (dir !== 'ltr' && I18nManager?.isRTL) ? 'rtl' : 'ltr'
    },
  }
}
