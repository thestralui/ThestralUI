import type { WindowSize as DisplayMetrics } from '../../../../contracts/src/environment/viewport'
import { measureViewport, viewport } from './viewport'

type DimensionsValue = { window: DisplayMetrics; screen: DisplayMetrics }
type Listener = (value: DimensionsValue) => void

function defaultWindow() {
  return typeof window !== 'undefined' && window.document ? window : undefined
}

export function dimensions(visual: boolean) {
  const initial = { fontScale: 1, height: 0, scale: 1, width: 0 }
  const server = { window: { ...initial }, screen: { ...initial } }
  const sources = new WeakMap<Window, ReturnType<typeof connect>>()
  function read(win: Window) {
    const state = viewport(win)
    if (!visual) return measureViewport(state)
    const size = win.getComputedStyle(win.document.documentElement).fontSize
    return measureViewport(state, (parseFloat(size) || 16) / 16)
  }

  function connect(win: Window) {
    const listeners = new Set<Listener>()
    function resize() {
      const value = read(win)
      listeners.forEach((notify) => notify(value))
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
    const dispose = viewport(win).subscribe(resize, visual)
    if (visual) {
      win.screen.orientation?.addEventListener?.('change', resize)
      watchDensity()
    }
    return {
      listeners,
      disconnect() {
        dispose()
        if (visual) {
          win.screen.orientation?.removeEventListener?.('change', resize)
          density?.removeEventListener?.('change', densityChanged)
        }
      },
    }
  }

  function removeEventListener(
    _type: 'change',
    handler: Listener,
    owner: Window | undefined = defaultWindow()
  ): void {
    if (!owner) return
    const source = sources.get(owner)
    if (source?.listeners.delete(handler) && !source.listeners.size) {
      source.disconnect()
      sources.delete(owner)
    }
  }

  return {
    get(
      dimension: keyof DimensionsValue,
      owner: Window | undefined = defaultWindow()
    ): DisplayMetrics {
      const value = owner ? read(owner) : server
      if (value[dimension] === undefined)
        throw new Error(`No dimension set for key ${dimension}`)
      return value[dimension]
    },
    set(initialDimensions: DimensionsValue | null): void {
      if (!initialDimensions) return
      if (defaultWindow()) throw new Error('Dimensions cannot be set in the browser')
      if (initialDimensions.screen != null) server.screen = initialDimensions.screen
      if (initialDimensions.window != null) server.window = initialDimensions.window
    },
    addEventListener(
      type: 'change',
      handler: Listener,
      owner: Window | undefined = defaultWindow()
    ) {
      if (owner) {
        let source = sources.get(owner)
        if (!source) sources.set(owner, (source = connect(owner)))
        source.listeners.add(handler)
      }
      return { remove: () => removeEventListener(type, handler, owner) }
    },
    removeEventListener,
  }
}
