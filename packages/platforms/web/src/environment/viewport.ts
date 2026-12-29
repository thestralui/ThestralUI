import type { WindowSize } from '../../../../contracts/src/environment/viewport'

type Target = {
  addEventListener(type: 'resize', listener: () => void): void
  removeEventListener(type: 'resize', listener: () => void): void
}
type Host = Target & {
  document: { documentElement: { clientHeight: number; clientWidth: number } }
  devicePixelRatio: number
  visualViewport?: (Target & { width: number; height: number }) | null
  screen: { height: number; width: number }
  [active]?: ViewportStore
}

type Snapshot = { window: WindowSize; screen: WindowSize }
type ViewportStore = {
  sheet: { peak: number; visible: number; mounted: number }
  host: Host
  layout?: Snapshot
  visible?: Snapshot
  subscribe(notify: () => void, includeVisual?: boolean): () => void
}
const snapshots = new WeakMap<Host, ViewportStore>()
// Separate package entries and module formats can share one mounted viewport.
// Reads alone never install a listener or put a property on the host.
const active: unique symbol = Symbol.for('@thestralui/viewport/1')

export function viewport(host: Host): ViewportStore {
  let store = host[active] ?? snapshots.get(host)
  if (!store) store = createViewport(host)
  snapshots.set(host, store)
  return store
}

function createViewport(host: Host): ViewportStore {
  const subscribers = new Set<() => void>()
  const visual = new Set<() => void>()
  const onResize = () => subscribers.forEach((notify) => notify())
  const onVisualResize = () => visual.forEach((notify) => notify())
  const store = {
    sheet: { peak: 0, visible: 0, mounted: 0 },
    host,
    subscribe(notify: () => void, includeVisual = false) {
      if (!subscribers.size) {
        Object.defineProperty(host, active, { configurable: true, value: store })
        host.addEventListener('resize', onResize)
      }
      subscribers.add(notify)
      if (includeVisual) {
        if (!visual.size) host.visualViewport?.addEventListener('resize', onVisualResize)
        visual.add(notify)
      }
      return () => {
        if (visual.delete(notify) && !visual.size)
          host.visualViewport?.removeEventListener('resize', onVisualResize)
        if (subscribers.delete(notify) && !subscribers.size) {
          host.removeEventListener('resize', onResize)
          delete host[active]
        }
      }
    },
  }
  return store
}

// Measuring dimensions is independent of sheet resize tracking. Layout and
// visual readings share subscriptions but each keeps its own stable snapshot.
export function measureViewport(store: ViewportStore, fontScale?: number): Snapshot {
  const host = store.host
  const key = fontScale === undefined ? 'layout' : 'visible'
  const snapshot = store[key]
  const root = host.document.documentElement
  const view = fontScale === undefined ? null : host.visualViewport
  const scale = host.devicePixelRatio || 1
  const height = view?.height ?? root.clientHeight
  const width = view?.width ?? root.clientWidth
  fontScale ??= 1
  const screen = host.screen
  if (
    !snapshot ||
    snapshot.window.scale !== scale ||
    snapshot.window.height !== height ||
    snapshot.window.width !== width ||
    snapshot.window.fontScale !== fontScale ||
    snapshot.screen.height !== screen.height ||
    snapshot.screen.width !== screen.width
  )
    return (store[key] = {
      window: { fontScale, height, scale, width },
      screen: { fontScale, height: screen.height, scale, width: screen.width },
    })
  return snapshot
}
