// Web focus restoration belongs to FocusScope.
import type { ThestralUIElement } from '@thestralui/core'

export function useNativeFocusReturn(
  _open: boolean | undefined,
  _trigger: React.RefObject<ThestralUIElement | null>
) {
  return noop
}

const noop = () => {}

export const useNativeFocusEnter: typeof import('./useNativeFocusReturn.native').useNativeFocusEnter =
  () => {}
