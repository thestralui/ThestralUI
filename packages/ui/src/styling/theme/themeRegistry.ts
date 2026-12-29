import { runtimeState } from '../../runtime/runtime'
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
    force() {
      this.revision++
      this.themeNameCache.clear()
      const roots = new Set<ID>()
      for (const [id, { parentId }] of this.allListeners) {
        if (!this.allListeners.has(parentId)) roots.add(id)
      }
      notifyThemeTree(roots, true)
    },
    sizes() {
      return {
        layers: Array.from(this.providerScopes.values()).filter((scope) => scope.layer)
          .length,
        parents: this.providerScopes.size,
        listeners: this.allListeners.size,
        listenerParents: Object.keys(this.listenersByParent).length,
      }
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

function currentRegistry() {
  return runtimeState().themes as ReturnType<typeof createRegistry> | undefined
}

export const forceUpdateThemes = () => currentRegistry()?.force()

export function getThemeProviderChainSizes() {
  return (
    currentRegistry()?.sizes() ?? {
      layers: 0,
      parents: 0,
      listeners: 0,
      listenerParents: 0,
    }
  )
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
