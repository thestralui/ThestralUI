import { I18nManager } from 'react-native'
// safe-area value resolution (native).
//
// reads insets from the global state set up by @thestralui/native/setup-safe-area
// (which keeps react-native-safe-area-context's provider snapshot in
// globalThis.__thestralui_safe_area__).
//
// access is via the global rather than a direct import to avoid a circular
// dependency between @thestralui/core and @thestralui/native.

import { type Edge, expandNativeSafeArea } from './safeArea'

function getInsetForEdge(edge: Edge): number {
  const g = globalThis as any
  // matches createGlobalState('safe_area', ...) in @thestralui/native
  const state = g.__thestralui_safe_area__
  if (state?.enabled && state.initialMetrics) {
    return state.initialMetrics.insets[edge] ?? 0
  }
  return 0
}

export function expandSafeAreaValue(
  key: string,
  direction?: unknown,
  insets?: Record<Edge, number> | null
): Array<[string, number]> | undefined {
  return expandNativeSafeArea(
    key,
    direction,
    insets,
    !!I18nManager?.isRTL,
    getInsetForEdge
  )
}
