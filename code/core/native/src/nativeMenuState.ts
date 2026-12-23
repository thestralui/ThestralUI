import { nativeControlFailure, resolveControl } from '@thestralui/constants'
import type { ComponentType } from 'react'

import { createGlobalState } from './globalState'

export type NativeMenuModule = {
  Root: ComponentType<any>
  Trigger: ComponentType<any>
  Content: ComponentType<any>
  Item: ComponentType<any>
  ItemTitle: ComponentType<any>
  ItemSubtitle: ComponentType<any>
  ItemIcon: ComponentType<any>
  ItemImage: ComponentType<any>
  ItemIndicator: ComponentType<any>
  Group: ComponentType<any>
  Label: ComponentType<any>
  Separator: ComponentType<any>
  Sub: ComponentType<any>
  SubTrigger: ComponentType<any>
  SubContent: ComponentType<any>
  CheckboxItem: ComponentType<any>
  Preview?: ComponentType<any>
  Auxiliary?: ComponentType<any>
}

/**
 * A native implementation for ThestralUI Menu and ContextMenu compound components.
 * Register one adapter before the first native menu renders.
 */
export type NativeMenuAdapter = {
  name: string
  Menu: NativeMenuModule
  ContextMenu: NativeMenuModule
}

type NativeMenuState = {
  enabled: boolean
  adapter: NativeMenuAdapter | null
  pending?: Array<{ peer: string; load: () => NativeMenuAdapter | null }>
}

const state = createGlobalState<NativeMenuState>('native-menu-adapter', {
  enabled: false,
  adapter: null,
})

/**
 * Registers the process-wide native menu implementation. Re-registering the same
 * named adapter supports fast refresh; registering a different adapter throws.
 */
export function registerNativeMenuAdapter(adapter: NativeMenuAdapter): void {
  resolveAdapter('Menu', adapter)
}

function checkedAdapter(current: NativeMenuAdapter | null, adapter: NativeMenuAdapter) {
  if (current && current.name !== adapter.name) {
    throw new Error(
      `A native menu adapter named "${current.name}" is already registered. ` +
        `Register exactly one adapter before rendering ThestralUI menus.`
    )
  }
  return adapter
}

// Setup selects native menus immediately. Resolve peers only on the first
// request, preserving the conflict check if two adapters were configured.
export function setupNativeMenu(
  peer: string,
  load: () => NativeMenuAdapter | null
): void {
  const current = state.get()
  state.set({
    ...current,
    enabled: true,
    pending: [...(current.pending ?? []), { peer, load }],
  })
}

export function getNativeMenuAdapter(): NativeMenuAdapter | null {
  return resolveAdapter('Menu')
}

function resolveAdapter(
  name: 'Menu' | 'ContextMenuRoot',
  registration?: NativeMenuAdapter
) {
  const { pending, adapter } = state.get()
  if (!pending && !registration) return adapter

  // Publish the entire configuration together. A failed lookup or conflict
  // must leave every loader pending for the next render, including retries.
  let next = adapter
  for (const { peer, load } of pending ?? []) {
    const loaded = load()
    if (!loaded) {
      nativeControlFailure(
        name,
        `Missing native module NativeMenuAdapter. Link the configured ${peer} peer and rebuild the app.`
      )
      return null
    }
    next = checkedAdapter(next, loaded)
  }
  if (registration) next = checkedAdapter(next, registration)
  state.set({ enabled: true, adapter: next })
  return next
}

// Registration is an app-level design choice, independent of whether the native peer linked.
export function usesNativeMenus(): boolean {
  return state.get().enabled
}

export function requireNativeMenu(
  name: 'Menu' | 'ContextMenuRoot'
): NativeMenuModule | null {
  const entry = resolveControl(name)
  if (entry.kind !== 'native' || entry.module !== 'NativeMenuAdapter') return null
  const adapter = resolveAdapter(name)
  if (!adapter && state.get().pending) return null // Already reported the missing peer.
  const module = entry.view === 'Menu' ? adapter?.Menu : adapter?.ContextMenu
  if (!module?.Root || !module.Trigger || !module.Content || !module.Item) {
    nativeControlFailure(
      name,
      'Missing native module NativeMenuAdapter. Register Expo UI or Zeego before mounting native menus.'
    )
    return null
  }
  return module
}
