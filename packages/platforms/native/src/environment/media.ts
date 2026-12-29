import type {
  MediaQueryList,
  Size,
  WindowSize,
} from '../../../../contracts/src/environment/viewport'
import { matchQuery } from './match-query'

type Subscription = { remove(): void }
type InputCapabilities = { hover: boolean; touch: boolean }
type InputBridge = {
  inputCapabilities?(): InputCapabilities
  addListener(
    name: 'onInputCapabilities',
    receive: (input: InputCapabilities) => void
  ): Subscription
}
type NativeQuery = MediaQueryList & {
  match(query: string, size: Size): boolean
  getSnapshot(): boolean
}
interface MediaHost {
  Dimensions: {
    get(name: 'window'): WindowSize
    addEventListener(event: 'change', listener: () => void): Subscription
  }
  AccessibilityInfo: {
    isReduceMotionEnabled(): Promise<boolean>
    addEventListener(
      event: 'reduceMotionChanged',
      listener: (value: boolean) => void
    ): Subscription
  }
}

export function createMediaQueries(
  native: MediaHost,
  readInput: () => InputBridge | undefined
): new (query: string) => NativeQuery {
  type Listener = () => void

  const inputQuery = /\(\s*(?:hover|pointer)\s*:/i
  const inputListeners = new Set<Listener>()
  let input: InputCapabilities | undefined
  let stopInput: (() => void) | undefined

  let connectInput: (() => void) | undefined
  let starting = false
  let queried = false

  function inputValues(query: string) {
    if (!inputQuery.test(query)) return
    // Config attaches listeners and reads all of them while the host is still
    // starting. Defer that subscription to the end of the current turn. A
    // direct query outside setup can read the native value synchronously.
    if (!starting) {
      queried = true
      connectInput?.()
    }
    const flags: InputCapabilities = input ??
      (starting ? undefined : readInput()?.inputCapabilities?.()) ?? {
        hover: false,
        touch: true,
      }
    return {
      hover: flags.hover ? 'hover' : 'none',
      pointer: flags.touch ? 'coarse' : flags.hover ? 'fine' : 'none',
    }
  }

  function subscribeInput(notify: Listener) {
    inputListeners.add(notify)
    if (inputListeners.size === 1) {
      let active = true
      let subscription: { remove(): void } | undefined
      const publish = (next: InputCapabilities) => {
        if (!active || (next.touch === input?.touch && next.hover === input?.hover))
          return
        input = next
        inputListeners.forEach((listener) => listener())
      }
      const connect = () => {
        if (!active || subscription) return
        starting = false
        const bridge = readInput()
        if (!bridge?.inputCapabilities) return
        connectInput = undefined
        subscription = bridge.addListener('onInputCapabilities', publish)
        publish(bridge.inputCapabilities())
      }
      connectInput = connect
      starting = !queried
      if (starting) queueMicrotask(connect)
      else {
        connect()
        if (!subscription) queueMicrotask(connect)
      }
      stopInput = () => {
        active = false
        subscription?.remove()
        input = undefined
        connectInput = undefined
        starting = false
      }
    }
    return () => {
      inputListeners.delete(notify)
      if (!inputListeners.size) {
        stopInput?.()
        stopInput = undefined
      }
    }
  }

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
    const result = native.AccessibilityInfo?.isReduceMotionEnabled?.()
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
      const subscription = native.AccessibilityInfo?.addEventListener?.(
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

  return class NativeMediaQueryList implements MediaQueryList {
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
        const releaseInput = inputQuery.test(this.query)
          ? subscribeInput(notify)
          : undefined
        const subscription = native.Dimensions.addEventListener('change', () => {
          if (active) notify()
        })
        this.disconnect = () => {
          active = false
          releaseInput?.()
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
        ...inputValues(query),
        'device-width': width,
        'device-height': height,
      })
    }

    get matches(): boolean {
      if (this.reducedMotionExpected && !reducedMotionListeners.size)
        refreshReducedMotion()
      return this.getSnapshot()
    }

    getSnapshot(): boolean {
      if (this.reducedMotionExpected) {
        return this.reducedMotionExpected === 'reduce'
          ? reducedMotionEnabled
          : !reducedMotionEnabled
      }
      const windowDimensions = native.Dimensions.get('window')
      const matches = matchQuery(this.query, {
        type: 'screen',
        orientation:
          windowDimensions.height > windowDimensions.width ? 'portrait' : 'landscape',
        ...windowDimensions,
        ...inputValues(this.query),
        'device-width': windowDimensions.width,
        'device-height': windowDimensions.height,
      })
      return matches
    }
  }
}
