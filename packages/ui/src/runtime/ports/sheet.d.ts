import type { RefObject } from 'react'

export const ThestralUIProvider: { getSheetGestures(): object }

export function useIdlePan<Gesture>(Gesture: { Pan(): Gesture }): Gesture
export function sheetPan<Gesture>(
  Gesture: { Pan(): Gesture },
  panGestureRef: RefObject<unknown>,
  callbacks: {
    begin(): void
    start(): void
    change(event: { translationY: number; velocityY: number }): void
    end(event: { velocityY: number }): void
    finalize(): void
  }
): Gesture
