import { createNativeRegistry, type NativeRegistry } from './engine.native'
import type { ViewSlots } from './types'
import {
  ROOT_SCOPE,
  getMirroredStateName,
  removeMirroredScope,
  setMirroredStateName,
} from './mirror'

export type {
  LinkHandle,
  RegistryStats,
  Unlink,
  ViewSlots,
  ViewStateSnapshot,
  ViewStateUpdate,
} from './types'
export { ROOT_SCOPE, getMirroredStateName } from './mirror'

const registry = createNativeRegistry()
export const isAvailable: NativeRegistry['isAvailable'] = registry.isAvailable
export const processStyleColors: NativeRegistry['processStyleColors'] =
  registry.processStyleColors
export const link: NativeRegistry['link'] = registry.link
export const linkTables: NativeRegistry['linkTables'] = registry.linkTables
export const unlink: NativeRegistry['unlink'] = registry.unlink
export const applyViewStates: NativeRegistry['applyViewStates'] = registry.applyViewStates
export const setTableState: NativeRegistry['setTableState'] = registry.setTableState
export const getViewState: NativeRegistry['getViewState'] = registry.getViewState
export const getStats: NativeRegistry['getStats'] = registry.getStats

/**
 * Set the active state name (e.g. theme name) for a scope and commit the
 * update natively. The JS mirror updates first so any concurrent React
 * render paints the same styles the engine commits.
 */
export function setStateName(stateName: string, scopeId: string = ROOT_SCOPE): void {
  setMirroredStateName(scopeId, stateName)
  registry.setStateName(stateName, scopeId)
}

export function removeScope(scopeId: string): void {
  removeMirroredScope(scopeId)
  registry.removeScope(scopeId)
}

/** Resolve the props a view should render right now, mirror-consistent. */
export function resolveSlots(
  slots: ViewSlots,
  scopeId: string = ROOT_SCOPE
): Record<string, unknown> {
  const name = getMirroredStateName(scopeId)
  return {
    ...slots.base,
    ...(name ? slots.state?.[name] : undefined),
  }
}
