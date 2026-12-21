import type { ThestralUIElement } from '@thestralui/core'
import type { RefObject } from 'react'
import {
  makePreferenceStore,
  type HapticFeedback,
  type SystemPreferences,
} from './appearanceModel'

export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'

export function performHaptic(_feedback: HapticFeedback) {}

/** Attach this ref to the selected choice when changing it can reflow the form. */
export function useMaterialSelectionReveal(
  _value?: string,
  _related?: readonly RefObject<ThestralUIElement | null>[]
): RefObject<ThestralUIElement | null> | undefined {
  return undefined
}

export function requestReaderFocus(node: { focus(): void }) {
  node.focus()
}

export const useSystemPreferences = makePreferenceStore((receive) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const queries: Partial<Record<keyof SystemPreferences, string>> = {
    reduceMotion: '(prefers-reduced-motion: reduce)',
    reduceTransparency: '(prefers-reduced-transparency: reduce)',
    increaseContrast: '(prefers-contrast: more)',
    differentiateWithoutColor: '(forced-colors: active)',
  }
  const cleanups = Object.entries(queries).map(([key, query]) => {
    const media = window.matchMedia(query)
    const update = () => receive({ [key]: media.matches })
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  })
  return () => cleanups.forEach((cleanup) => cleanup())
})
