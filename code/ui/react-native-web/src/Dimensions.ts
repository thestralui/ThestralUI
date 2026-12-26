'use client'

export type DisplayMetrics = {
  fontScale: number
  height: number
  scale: number
  width: number
}

type DimensionsValue = {
  window: DisplayMetrics
  screen: DisplayMetrics
}

type DimensionKey = 'window' | 'screen'
type DimensionEventListenerType = 'change'

type Listener = (value: DimensionsValue) => void

const initial = { fontScale: 1, height: 0, scale: 1, width: 0 }
const server = { window: { ...initial }, screen: { ...initial } }
const stores = new WeakMap<Window, ReturnType<typeof createStore>>()

function createStore(win: Window) {
  const listeners = new Set<Listener>()
  let value: DimensionsValue

  function read() {
    const root = win.document.documentElement
    const scale = win.devicePixelRatio || 1
    const height = win.visualViewport?.height ?? root.clientHeight
    const width = win.visualViewport?.width ?? root.clientWidth
    const fontScale = (parseFloat(win.getComputedStyle(root).fontSize) || 16) / 16
    if (
      !value ||
      value.window.scale !== scale ||
      value.window.height !== height ||
      value.window.width !== width ||
      value.window.fontScale !== fontScale ||
      value.screen.height !== win.screen.height ||
      value.screen.width !== win.screen.width
    ) {
      value = {
        window: {
          fontScale,
          height,
          scale,
          width,
        },
        screen: {
          fontScale,
          height: win.screen.height,
          scale,
          width: win.screen.width,
        },
      }
    }
    return value
  }

  function resize() {
    const next = read()
    listeners.forEach((handler) => handler(next))
  }

  let density: MediaQueryList | undefined
  function watchDensity() {
    density?.removeEventListener?.('change', densityChanged)
    density = win.matchMedia?.('(resolution: ' + (win.devicePixelRatio || 1) + 'dppx)')
    density?.addEventListener?.('change', densityChanged)
  }
  function densityChanged() {
    watchDensity()
    resize()
  }
  function connect() {
    win.addEventListener('resize', resize)
    win.visualViewport?.addEventListener('resize', resize)
    win.screen.orientation?.addEventListener?.('change', resize)
    watchDensity()
  }
  function disconnect() {
    win.removeEventListener('resize', resize)
    win.visualViewport?.removeEventListener('resize', resize)
    win.screen.orientation?.removeEventListener?.('change', resize)
    density?.removeEventListener?.('change', densityChanged)
    density = undefined
  }
  return { listeners, read, connect, disconnect }
}

function storeFor(win: Window) {
  let store = stores.get(win)
  if (!store) {
    store = createStore(win)
    stores.set(win, store)
  }
  return store
}

function defaultWindow() {
  return typeof window !== 'undefined' && window.document ? window : undefined
}

export const Dimensions = {
  get(
    dimension: DimensionKey,
    owner: Window | undefined = defaultWindow()
  ): DisplayMetrics {
    const value = owner ? storeFor(owner).read() : server
    if (value[dimension] === undefined)
      throw new Error(`No dimension set for key ${dimension}`)
    return value[dimension]
  },

  set(initialDimensions: DimensionsValue | null): void {
    if (initialDimensions) {
      if (typeof window !== 'undefined') {
        throw new Error('Dimensions cannot be set in the browser')
      }
      if (initialDimensions.screen != null) server.screen = initialDimensions.screen
      if (initialDimensions.window != null) server.window = initialDimensions.window
    }
  },

  addEventListener(
    type: DimensionEventListenerType,
    handler: Listener,
    owner: Window | undefined = defaultWindow()
  ) {
    if (owner) {
      const { listeners, connect } = storeFor(owner)
      if (!listeners.size) connect()
      listeners.add(handler)
    }
    return { remove: () => Dimensions.removeEventListener(type, handler, owner) }
  },

  removeEventListener(
    _type: DimensionEventListenerType,
    handler: Listener,
    owner: Window | undefined = defaultWindow()
  ): void {
    if (owner) {
      const { listeners, disconnect } = storeFor(owner)
      if (listeners.delete(handler) && !listeners.size) disconnect()
    }
  },
}
