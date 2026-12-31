import { currentRuntime, runtimeState } from '../../runtime/runtime'
import type { ThemeScope, ThemeState } from '../types/types'

type ID = string

function createRegistry() {
  return {
    allListeners: new Map<ID, { parentId: ID; notify: (forced?: boolean) => void }>(),
    listenersByParent: {} as Record<ID, Set<ID>>,
    providerScopes: new Map<ID, ThemeScope>(),
    snapshots: new WeakMap<ThemeState, ThemeScope>(),
    nextSubscriber: 0,
    palette: undefined as object | undefined,
    themeNameCache: new Map<string, string | null>(),
    revision: 0,
    notify(descendants: Set<ID>, forced?: boolean) {
      // Set iteration visits newly added entries once, in parent-before-child order.
      for (const child of descendants) {
        this.listenersByParent[child]?.forEach((nested) => descendants.add(nested))
      }
      for (const child of descendants) this.allListeners.get(child)?.notify(forced)
    },
  }
}

export function themeRegistry() {
  return (runtimeState().themes ??= createRegistry()) as ReturnType<typeof createRegistry>
}

export function subscribeTheme(
  parentId: string,
  id: string,
  notify: (forced?: boolean) => void
) {
  const { allListeners, listenersByParent } = themeRegistry()
  allListeners.set(id, { parentId, notify })
  const siblings = (listenersByParent[parentId] ||= new Set())
  siblings.add(id)
  return () => {
    allListeners.delete(id)
    siblings.delete(id)
    if (!siblings.size) delete listenersByParent[parentId]
  }
}

type Registry = ReturnType<typeof createRegistry>

export const forceUpdateThemes = () => {
  const store = currentRuntime()?.themes as Registry | undefined
  if (!store) return
  store.revision++
  store.themeNameCache.clear()
  const roots = new Set<ID>()
  for (const [id, { parentId }] of store.allListeners) {
    if (!store.allListeners.has(parentId)) roots.add(id)
  }
  store.notify(roots, true)
}

export function getThemeProviderChainSizes() {
  const store = currentRuntime()?.themes as Registry | undefined
  return {
    layers: store
      ? [...store.providerScopes.values()].filter((scope) => scope.layer).length
      : 0,
    parents: store?.providerScopes.size ?? 0,
    listeners: store?.allListeners.size ?? 0,
    listenerParents: store ? Object.keys(store.listenersByParent).length : 0,
  }
}

export function scheduleUpdate(id: string, reconnect?: true) {
  const store = themeRegistry()
  // Reconnecting descendants catch up to a revision already published.
  if (!reconnect) store.revision++
  store.notify(new Set(store.listenersByParent[id]), reconnect)
}
