import type { ThestralUIElement } from '@thestralui/core'
import type { RefObject } from 'react'
import { observePreferences } from './browserPreferences'
import { makePreferenceStore, type HapticFeedback } from './appearanceModel'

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

export const useSystemPreferences = makePreferenceStore((receive) =>
  observePreferences(typeof window === 'undefined' ? undefined : window, receive)
)
