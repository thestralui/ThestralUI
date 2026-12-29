'use client'

import { deliver } from './timings'

import type { Frames } from '../../../contracts/src/environment/frames'

export type FrameDrop = {
  kind: 'frame-drop'
  startTime: number
  duration: number
  droppedFrames: number
}

/** Estimate missed JS animation frames during a caller-owned observation window. */
export function observeFrames(
  readFrames: () => Frames | undefined,
  onDrop: (event: FrameDrop) => void,
  frameBudgetMs = 1000 / 60
): () => void {
  if (!Number.isFinite(frameBudgetMs) || frameBudgetMs <= 0) {
    throw new RangeError('frameBudgetMs must be a positive finite number')
  }
  const frames = readFrames()
  if (!frames) return () => {}
  const clock = frames
  let previousTime: number | undefined
  let pending: number | undefined

  function tick(timestamp: number) {
    // Queue first so a consumer can cancel the next frame from inside onDrop.
    pending = clock.requestFrame(tick)
    const startTime = previousTime
    previousTime = timestamp
    if (startTime === undefined) return

    const duration = timestamp - startTime
    const droppedFrames = Math.round(duration / frameBudgetMs) - 1
    if (droppedFrames > 0) {
      deliver(onDrop, { kind: 'frame-drop', startTime, duration, droppedFrames })
    }
  }

  function pause() {
    if (pending !== undefined) clock.cancelFrame(pending)
    pending = undefined
    previousTime = undefined
  }

  function syncVisibility(visible: boolean) {
    if (!visible) pause()
    else if (pending === undefined) pending = clock.requestFrame(tick)
  }

  const unsubscribe = clock.subscribeVisibility(syncVisibility)
  syncVisibility(clock.isVisible())
  return () => {
    unsubscribe()
    pause()
  }
}
