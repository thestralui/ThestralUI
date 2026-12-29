import type { ComponentRef, KeyboardEvent } from 'react'
import type { NativeScrollEvent } from '../types/native'

export const MIN_KEYBOARD_HEIGHT: 80
export function getStableLayoutViewportHeight(): number
export function trackSheetViewport(report?: (height: number) => void): () => void
export function getMaxViewportHeight(): number
export function getVisibleViewportHeight(): number
export function getWebKeyboardResizeHeight(): number
export function getWebVisualViewportOffsetTop(): number
export function getWebKeyboardBottomInset(): number
export function dismissEditable(): void
export function observeSheetKeyboard(
  update: (editable: boolean) => void
): (() => void) | undefined
export function observeFocusedInput(schedule: () => void): () => void
export function revealFocusedInput(
  host: unknown,
  occludedHeight: number
): number | undefined
export function suspendSheetSelection(): () => void
export function sheetEscapeTarget(host: unknown): {
  doc: ComponentRef<'span'>['ownerDocument']
  listen(escape: (event: KeyboardEvent['nativeEvent']) => void): () => void | undefined
}
type SheetScroller = ComponentRef<'span'>
export function sheetScrollEvent(
  node: SheetScroller,
  y: number
): {
  nativeEvent: Pick<
    NativeScrollEvent,
    'contentOffset' | 'contentSize' | 'layoutMeasurement'
  >
  timeStamp: number
}
export function sheetContains(host: SheetScroller, target: unknown): boolean
