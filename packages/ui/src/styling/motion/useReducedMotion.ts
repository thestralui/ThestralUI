'use client'

import { useSyncExternalStore } from 'react'
import { matchMedia } from '../../runtime/ports/matchMedia'

// Native preference reads are asynchronous. Rendering uses the last confirmed
// value and subscribing refreshes it when the component becomes visible.
type MotionQuery = ReturnType<typeof matchMedia> & { getSnapshot?: () => boolean }
let preference: MotionQuery | undefined
const query = (): MotionQuery =>
  (preference ??= matchMedia('(prefers-reduced-motion: reduce)'))

export const getReducedMotion = () => query().matches

function getMotionSnapshot() {
  const media = query()
  return media.getSnapshot?.() ?? media.matches
}

function subscribe(listener: () => void) {
  const media = query()
  media.addListener(listener)
  return () => media.removeListener(listener)
}

const noMotion = () => false
const noSubscription = () => () => {}

export const useAnimationReducedMotion = (enabled: boolean) =>
  useSyncExternalStore(
    enabled ? subscribe : noSubscription,
    enabled ? getMotionSnapshot : noMotion,
    noMotion
  )

export const useReducedMotion = () => useAnimationReducedMotion(true)
