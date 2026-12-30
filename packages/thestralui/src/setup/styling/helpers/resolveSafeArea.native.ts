import { I18nManager } from '@thestralui/native/rendering/primitives.native'
import type { Edge } from '@thestralui/core/style/expand/safeArea'
import { expandInsets } from '@thestralui/native/environment/insets'
import { inset } from './resolveSafeAreaVariable.native'

export function expandSafeAreaValue(
  key: string,
  direction?: unknown,
  insets?: Record<Edge, number> | null
): Array<[string, number]> | undefined {
  return expandInsets(inset, !!I18nManager?.isRTL, key, direction, insets)
}
