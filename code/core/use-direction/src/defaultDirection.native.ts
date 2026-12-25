import { I18nManager } from 'react-native'
export function getDefaultDirection(): 'rtl' | 'ltr' {
  return I18nManager?.isRTL ? ('rtl' as const) : ('ltr' as const)
}
