import type { ComponentRef, KeyboardEvent } from 'react'
import type { NativeScrollEvent } from '../types/native'

export let MIN_KEYBOARD_HEIGHT: 80

export let getStableLayoutViewportHeight: () => number

export function bindSheetViewportHeight(measure: typeof getStableLayoutViewportHeight) {
  getStableLayoutViewportHeight = measure
}

export let trackSheetViewport: (report?: (height: number) => void) => () => void

export let getMaxViewportHeight: () => number

export let getVisibleViewportHeight: () => number

export let getWebKeyboardResizeHeight: () => number

export let getWebVisualViewportOffsetTop: () => number

export let getWebKeyboardBottomInset: () => number

export let dismissEditable: () => void

export let observeSheetKeyboard: (
  update: (editable: boolean) => void
) => (() => void) | undefined

export let observeFocusedInput: (schedule: () => void) => () => void

export let revealFocusedInput: (
  host: unknown,
  occludedHeight: number
) => number | undefined

export let suspendSheetSelection: () => () => void

export let sheetEscapeTarget: (host: unknown) => {
  doc: ComponentRef<'span'>['ownerDocument']
  listen(escape: (event: KeyboardEvent['nativeEvent']) => void): () => void | undefined
}

type SheetScroller = ComponentRef<'span'>

export let sheetScrollEvent: (
  node: SheetScroller,
  y: number
) => {
  nativeEvent: Pick<
    NativeScrollEvent,
    'contentOffset' | 'contentSize' | 'layoutMeasurement'
  >
  timeStamp: number
}

export let sheetContains: (host: SheetScroller, target: unknown) => boolean

export function bindStylingPortsSheetViewport(host: {
  MIN_KEYBOARD_HEIGHT: typeof MIN_KEYBOARD_HEIGHT
  getStableLayoutViewportHeight: typeof getStableLayoutViewportHeight
  trackSheetViewport: typeof trackSheetViewport
  getMaxViewportHeight: typeof getMaxViewportHeight
  getVisibleViewportHeight: typeof getVisibleViewportHeight
  getWebKeyboardResizeHeight: typeof getWebKeyboardResizeHeight
  getWebVisualViewportOffsetTop: typeof getWebVisualViewportOffsetTop
  getWebKeyboardBottomInset: typeof getWebKeyboardBottomInset
  dismissEditable: typeof dismissEditable
  observeSheetKeyboard: typeof observeSheetKeyboard
  observeFocusedInput: typeof observeFocusedInput
  revealFocusedInput: typeof revealFocusedInput
  suspendSheetSelection: typeof suspendSheetSelection
  sheetEscapeTarget: typeof sheetEscapeTarget
  sheetScrollEvent: typeof sheetScrollEvent
  sheetContains: typeof sheetContains
}) {
  ;({
    MIN_KEYBOARD_HEIGHT,
    getStableLayoutViewportHeight,
    trackSheetViewport,
    getMaxViewportHeight,
    getVisibleViewportHeight,
    getWebKeyboardResizeHeight,
    getWebVisualViewportOffsetTop,
    getWebKeyboardBottomInset,
    dismissEditable,
    observeSheetKeyboard,
    observeFocusedInput,
    revealFocusedInput,
    suspendSheetSelection,
    sheetEscapeTarget,
    sheetScrollEvent,
    sheetContains,
  } = host)
}
