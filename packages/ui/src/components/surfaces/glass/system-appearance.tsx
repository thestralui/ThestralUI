import type { ThestralUIElement } from '../../../styling/types/types'
import type { RefObject } from 'react'
import { observePreferences } from '../../../runtime/ports/preferences'
import { makePreferenceStore, type HapticFeedback } from './appearance'

export { SystemSymbol } from '../../media/icon/control-symbol'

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
  observePreferences(receive)
)
