import type { MediaQueryList } from '@thestralui/web'
import { AccessibilityInfo, Dimensions } from 'react-native'

import { matchQuery } from './matchQuery'

type Listener = () => void

// detect prefers-reduced-motion queries so we can subscribe to
// AccessibilityInfo instead of Dimensions
// matches "(prefers-reduced-motion: reduce)" / "(prefers-reduced-motion: no-preference)"
const REDUCED_MOTION_RE = /\(\s*prefers-reduced-motion\s*:\s*([a-z-]+)\s*\)/i

// shared subscription to AccessibilityInfo so we set up a single native listener
// regardless of how many media queries use it
// Avoid starting an entrance animation before the first accessibility read.
let reducedMotionEnabled = true
const reducedMotionListeners = new Set<Listener>()
let stopReducedMotion: (() => void) | undefined

let pendingMotionRead: object | undefined

function publishReducedMotion(value: boolean) {
  if (value === reducedMotionEnabled) return
  reducedMotionEnabled = value
  reducedMotionListeners.forEach((notify) => notify())
}

function refreshReducedMotion() {
  if (pendingMotionRead) return
  const result = AccessibilityInfo?.isReduceMotionEnabled?.()
  if (!result) return publishReducedMotion(false)
  const read = {}
  pendingMotionRead = read
  function finish(value?: boolean) {
    if (pendingMotionRead !== read) return
    pendingMotionRead = undefined
    if (value !== undefined) publishReducedMotion(value)
  }
  result.then(finish, () => finish(false))
}

function subscribeReducedMotion(listener: Listener) {
  reducedMotionListeners.add(listener)
  if (reducedMotionListeners.size === 1) {
    let active = true
    const subscription = AccessibilityInfo?.addEventListener?.(
      'reduceMotionChanged',
      (value) => {
        if (!active) return
        pendingMotionRead = undefined
        publishReducedMotion(value)
      }
    )
    refreshReducedMotion()
    stopReducedMotion = () => {
      active = false
      pendingMotionRead = undefined
      subscription?.remove()
    }
  }
  return () => {
    reducedMotionListeners.delete(listener)
    if (!reducedMotionListeners.size) {
      stopReducedMotion?.()
      stopReducedMotion = undefined
    }
  }
}

export class NativeMediaQueryList implements MediaQueryList {
  private listeners = new Set<Listener>()
  private reducedMotionExpected: string | undefined
  private disconnect?: () => void

  constructor(private query: string) {
    this.reducedMotionExpected = query.match(REDUCED_MOTION_RE)?.[1]
  }

  addListener(listener: Listener): void {
    if (this.listeners.has(listener)) return
    this.listeners.add(listener)
    if (this.listeners.size !== 1) return
    const notify = () => this.listeners.forEach((observer) => observer())
    if (this.reducedMotionExpected) {
      this.disconnect = subscribeReducedMotion(notify)
    } else {
      let active = true
      const subscription = Dimensions.addEventListener('change', () => {
        if (active) notify()
      })
      this.disconnect = () => {
        active = false
        subscription?.remove()
      }
    }
  }

  removeListener(listener: Listener): void {
    this.listeners.delete(listener)
    if (!this.listeners.size) {
      const disconnect = this.disconnect
      this.disconnect = undefined
      disconnect?.()
    }
  }

  match(query: string, { width, height }: { width: number; height: number }): boolean {
    const reducedMotionMatch = query.match(REDUCED_MOTION_RE)
    if (reducedMotionMatch) {
      const expected = reducedMotionMatch[1]
      return expected === 'reduce' ? reducedMotionEnabled : !reducedMotionEnabled
    }
    return matchQuery(query, {
      type: 'screen',
      orientation: height > width ? 'portrait' : 'landscape',
      'device-width': width,
      'device-height': height,
    })
  }

  get matches(): boolean {
    if (this.reducedMotionExpected && !reducedMotionListeners.size) refreshReducedMotion()
    return this.getSnapshot()
  }

  getSnapshot(): boolean {
    if (this.reducedMotionExpected) {
      return this.reducedMotionExpected === 'reduce'
        ? reducedMotionEnabled
        : !reducedMotionEnabled
    }
    const windowDimensions = Dimensions.get('window')
    const matches = matchQuery(this.query, {
      type: 'screen',
      orientation:
        windowDimensions.height > windowDimensions.width ? 'portrait' : 'landscape',
      ...windowDimensions,
      'device-width': windowDimensions.width,
      'device-height': windowDimensions.height,
    })
    return matches
  }
}
