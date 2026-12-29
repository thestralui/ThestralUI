import type { SafeAreaInsets } from '../../../../contracts/src/environment/insets'
import { expandNativeSafeArea } from '../../../../core/src/style/expand/safeArea'

type Edge = keyof SafeAreaInsets
type InsetsSource = {
  readonly didSetup: boolean
  getInsets(): SafeAreaInsets
  subscribe(listener: () => void): () => void
}

export function createInsetsReader(read: () => InsetsSource) {
  let didWarnMissingSetup = false
  function inset(edge: Edge) {
    return read().getInsets()[edge] ?? 0
  }
  function resolveSafeAreaVariable(name: string): number | undefined {
    const edge = name.startsWith('safe-area-') ? name.slice(10) : ''
    if (edge !== 'top' && edge !== 'right' && edge !== 'bottom' && edge !== 'left') {
      return
    }

    if (!read().didSetup) {
      if (process.env.NODE_ENV !== 'production' && !didWarnMissingSetup) {
        didWarnMissingSetup = true
        console.warn(
          '[thestralui] safe-area variables on native require importing @thestralui/native/setup-safe-area and wrapping the app in the SafeAreaProvider from react-native-safe-area-context.'
        )
      }
      return 0
    }

    return inset(edge)
  }

  function subscribeToSafeArea(listener: () => void): () => void {
    return read().subscribe(listener)
  }

  return { inset, resolveSafeAreaVariable, subscribeToSafeArea }
}

export function expandInsets(
  read: (edge: Edge) => number,
  rtl: boolean,
  key: string,
  direction?: unknown,
  insets?: SafeAreaInsets | null
) {
  return expandNativeSafeArea(key, direction, insets, rtl, read)
}
