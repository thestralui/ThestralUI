import {
  I18nManager,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from '../../../runtime/ports/native-host'

export function useProgressDirection<T>(direction: unknown, style: unknown, trackRef: T) {
  const layout = StyleSheet.flatten(style as StyleProp<ViewStyle>)
  return {
    trackRef,
    style: layout,
    // System controls handle their own layout. Resolve the JavaScript
    // direction only when the drawn track needs a transform.
    get direction(): 'rtl' | 'ltr' {
      const dir = direction ?? layout?.direction
      return dir === 'rtl' || (dir !== 'ltr' && I18nManager?.isRTL) ? 'rtl' : 'ltr'
    },
  }
}
