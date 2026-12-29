'use client'

import type { Frames } from './frameClock'
import { observeFrames, type FrameDrop } from './observeFrames'
export type { FrameDrop } from './observeFrames'

function readFrames(): Frames | undefined {
  if (
    typeof requestAnimationFrame !== 'function' ||
    typeof cancelAnimationFrame !== 'function'
  )
    return

  const page =
    typeof document !== 'undefined' && 'hidden' in document ? document : undefined
  return {
    requestFrame: (tick: (timestamp: number) => void) => requestAnimationFrame(tick),
    cancelFrame: (handle: number) => cancelAnimationFrame(handle),
    isVisible: () => !page?.hidden,
    subscribeVisibility(listener) {
      const changed = () => listener(!page?.hidden)
      page?.addEventListener('visibilitychange', changed)
      return () => page?.removeEventListener('visibilitychange', changed)
    },
  }
}

/** Estimate missed JS animation frames during a caller-owned observation window. */
export function startFrameObserver(
  onDrop: (event: FrameDrop) => void,
  frameBudgetMs = 1000 / 60
): () => void {
  return observeFrames(readFrames, onDrop, frameBudgetMs)
}
