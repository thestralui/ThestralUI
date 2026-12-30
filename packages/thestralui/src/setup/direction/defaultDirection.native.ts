import { nativeHost as ReactNative } from '@thestralui/native/rendering/primitives.native'

export function getDefaultDirection(): 'rtl' | 'ltr' {
  return 'I18nManager' in ReactNative && ReactNative.I18nManager?.isRTL ? 'rtl' : 'ltr'
}
