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
    if (
      !value ||
      value.window.scale !== scale ||
      value.window.height !== root.clientHeight ||
      value.window.width !== root.clientWidth ||
      value.screen.height !== win.screen.height ||
      value.screen.width !== win.screen.width
    ) {
      value = {
        window: {
          fontScale: 1,
          height: root.clientHeight,
          scale,
          width: root.clientWidth,
        },
        screen: {
          fontScale: 1,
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

  return { listeners, read, resize }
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
      const { listeners, resize } = storeFor(owner)
      if (!listeners.size) owner.addEventListener('resize', resize)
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
      const { listeners, resize } = storeFor(owner)
      if (listeners.delete(handler) && !listeners.size) {
        owner.removeEventListener('resize', resize)
      }
    }
  },
}
