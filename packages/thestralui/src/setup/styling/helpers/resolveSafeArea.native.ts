import { I18nManager } from 'react-native'
import type { Edge } from './safeArea'
import { expandInsets } from './nativeInsets'
import { inset } from './resolveSafeAreaVariable.native'

export function expandSafeAreaValue(
  key: string,
  direction?: unknown,
  insets?: Record<Edge, number> | null
): Array<[string, number]> | undefined {
  return expandInsets(inset, !!I18nManager?.isRTL, key, direction, insets)
}
