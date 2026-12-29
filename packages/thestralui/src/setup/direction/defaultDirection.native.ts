import * as ReactNative from 'react-native'

export function getDefaultDirection(): 'rtl' | 'ltr' {
  return 'I18nManager' in ReactNative && ReactNative.I18nManager?.isRTL ? 'rtl' : 'ltr'
}
