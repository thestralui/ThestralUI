import { checkedRuntime } from '@thestralui/ui/runtime/runtime'
import type { SafeAreaState, SafeAreaInsets, SafeAreaFrame } from './types'

function store() {
  return (checkedRuntime().safeArea ??= {
    state: {
      didSetup: false,
      enabled: false,
      useSafeAreaInsets: null,
      useSafeAreaFrame: null,
      initialMetrics: null,
    },
    setup: new Set(),
    listeners: new Set(),
  }) as { state: SafeAreaState; setup: Set<() => void>; listeners: Set<() => void> }
}

const defaultInsets: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
const defaultFrame: SafeAreaFrame = { x: 0, y: 0, width: 0, height: 0 }

export interface SafeAreaAccessor {
  readonly didSetup: boolean
  readonly isEnabled: boolean
  readonly state: SafeAreaState
  set(updates: Partial<SafeAreaState>): void
  subscribeSetup?(listener: () => void): () => void
  subscribe(listener: () => void): () => void
  /** get the current insets snapshot */
  getInsets(): SafeAreaInsets
  /** get the current frame snapshot */
  getFrame(): SafeAreaFrame
}

const safeArea: SafeAreaAccessor = {
  get didSetup() {
    return store().state.didSetup
  },
  get isEnabled() {
    return store().state.enabled
  },
  get state() {
    return store().state
  },
  set(updates) {
    const current = store().state
    const previousMetrics = current.initialMetrics
    const previousHook = current.useSafeAreaInsets
    const enabled = current.enabled
    const didSetup = current.didSetup
    Object.assign(current, updates)
    if (
      current.useSafeAreaInsets !== previousHook ||
      enabled !== current.enabled ||
      didSetup !== current.didSetup
    ) {
      store().setup.forEach((listener) => listener())
    }
    if (
      enabled !== current.enabled ||
      didSetup !== current.didSetup ||
      current.initialMetrics !== previousMetrics
    ) {
      store().listeners.forEach((listener) => listener())
    }
  },
  subscribeSetup(listener) {
    const listeners = store().setup
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  subscribe(listener) {
    const listeners = store().listeners
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getInsets() {
    const current = store().state
    if (!current.enabled || !current.initialMetrics) {
      return defaultInsets
    }
    return current.initialMetrics.insets
  },
  getFrame() {
    const current = store().state
    if (!current.enabled || !current.initialMetrics) {
      return defaultFrame
    }
    return current.initialMetrics.frame
  },
}

export function getSafeArea(): SafeAreaAccessor {
  return safeArea
}

export function hasSafeAreaSetup(): boolean {
  return store().state.didSetup
}
