import * as ReactNative from '../../../runtime/ports/native-host'

export function mirrorGroupEdges(direction?: 'ltr' | 'rtl') {
  const manager = 'I18nManager' in ReactNative ? ReactNative.I18nManager : undefined
  if (!(direction ? direction === 'rtl' : manager?.isRTL)) return false

  // Android mirrors physical borders for each RTL view. Fabric on iOS
  // converts them to logical edges only for an RTL layout root.
  const autoSwap =
    manager?.doLeftAndRightSwapInRTL &&
    (ReactNative.Platform.OS === 'android' || manager.isRTL)
  return !autoSwap
}
