import { getRuntime } from '../../runtime/runtime'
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
  }
}

export function themeRegistry() {
  return (getRuntime().themes ??= createRegistry()) as ReturnType<typeof createRegistry>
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

export const forceUpdateThemes = () => {
  const store = themeRegistry()
  const { allListeners, themeNameCache } = store
  store.revision++
  themeNameCache.clear()
  const roots = new Set<ID>()
  for (const [id, { parentId }] of allListeners) {
    if (!allListeners.has(parentId)) roots.add(id)
  }
  notifyThemeTree(roots, true)
}

export function getThemeProviderChainSizes() {
  const { providerScopes, allListeners, listenersByParent } = themeRegistry()
  return {
    layers: Array.from(providerScopes.values()).filter((scope) => scope.layer).length,
    parents: providerScopes.size,
    listeners: allListeners.size,
    listenerParents: Object.keys(listenersByParent).length,
  }
}

export function scheduleUpdate(id: string) {
  const store = themeRegistry()
  store.revision++
  notifyThemeTree(new Set(store.listenersByParent[id]))
}

export function notifyThemeTree(descendants: Set<ID>, forced?: boolean) {
  const { listenersByParent, allListeners } = themeRegistry()
  // Set iteration visits newly added entries once, in parent-before-child order.
  for (const child of descendants) {
    listenersByParent[child]?.forEach((nested) => descendants.add(nested))
  }
  for (const child of descendants) allListeners.get(child)?.notify(forced)
}
