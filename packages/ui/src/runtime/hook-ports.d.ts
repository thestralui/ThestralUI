// Conditional package entries supply the implementations until setup owns them.
import type { Preferences } from '../../../contracts/src/environment/preferences'
import type { Viewport } from '../../../contracts/src/environment/viewport'
import type { KeyboardMetrics } from '../../../contracts/src/environment/insets'

export const getDefaultDirection: Preferences['getDirection']
export const getWindowSize: Viewport['getWindowSize']
export const subscribe: Viewport['subscribe']
export function useKeyboardFrame(beforeAnimation?: boolean): KeyboardMetrics | undefined
export const keyboardVisibility:
  | {
      useKeyboardVisible?: never
      observeViewportHeight(report: (occluded: number) => void): void | (() => void)
    }
  | { useKeyboardVisible(): boolean; observeViewportHeight?: never }
export function readClock(): { now(): number } | undefined
