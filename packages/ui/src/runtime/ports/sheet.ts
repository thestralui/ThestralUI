import type { RefObject } from 'react'

export let ThestralUIProvider: { getSheetGestures(): object }

export let useIdlePan: <Gesture>(Gesture: { Pan(): Gesture }) => Gesture

export let sheetPan: <Gesture>(
  Gesture: { Pan(): Gesture },
  panGestureRef: RefObject<unknown>,
  callbacks: {
    begin(): void
    start(): void
    change(event: { translationY: number; velocityY: number }): void
    end(event: { velocityY: number }): void
    finalize(): void
  }
) => Gesture

export function bindSheetCommon(host: { ThestralUIProvider: typeof ThestralUIProvider }) {
  ;({ ThestralUIProvider } = host)
}

export function bindSheetNative(host: {
  useIdlePan: typeof useIdlePan
  sheetPan: typeof sheetPan
}) {
  ;({ useIdlePan, sheetPan } = host)
}
