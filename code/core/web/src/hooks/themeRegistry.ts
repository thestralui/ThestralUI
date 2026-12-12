import type { ThemeScope } from '../types'

type ID = string

const allListeners = new Map<ID, { parentId: ID; notify: (forced?: boolean) => void }>()
export const listenersByParent: Record<ID, Set<ID>> = {}
export const providerScopes = new Map<ID, ThemeScope>()
export let themeRevision = 0

export function subscribeTheme(
  parentId: string,
  id: string,
  notify: (forced?: boolean) => void
) {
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
  themeRevision++
  themeNameCache.clear()
  const roots = new Set<ID>()
  for (const [id, { parentId }] of allListeners) {
    if (!allListeners.has(parentId)) roots.add(id)
  }
  notifyThemeTree(roots, true)
}

export const getThemeProviderChainSizes = () => ({
  layers: Array.from(providerScopes.values()).filter((scope) => scope.layer).length,
  parents: providerScopes.size,
  listeners: allListeners.size,
  listenerParents: Object.keys(listenersByParent).length,
})

export const themeNameCache = new Map<string, string | null>()

export function scheduleUpdate(id: string) {
  themeRevision++
  notifyThemeTree(new Set(listenersByParent[id]))
}

export function notifyThemeTree(descendants: Set<ID>, forced?: boolean) {
  // Set iteration visits newly added entries once, in parent-before-child order.
  for (const child of descendants) {
    listenersByParent[child]?.forEach((nested) => descendants.add(nested))
  }
  for (const child of descendants) allListeners.get(child)?.notify(forced)
}
