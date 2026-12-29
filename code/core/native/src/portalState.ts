import { createGlobalState } from './globalState'
import type { PortalBinding } from './contracts/portal'
import type { NativePortalState } from './types'
import type { ComponentType } from 'react'

type Selection = NativePortalState & { binding?: PortalBinding }

const state = createGlobalState<Selection>(`portal`, {
  enabled: false,
  type: null,
})

export interface PortalAccessor {
  readonly isEnabled: boolean
  readonly ready: boolean
  readonly state: NativePortalState
  set(newState: NativePortalState): void
}

export function getPortal(): PortalAccessor {
  return {
    get isEnabled(): boolean {
      return state.get().enabled
    },
    get ready(): boolean {
      return state.get().enabled && !!portalBinding()
    },
    get state(): NativePortalState {
      return state.get()
    },
    set(newState: NativePortalState): void {
      state.set(newState)
    },
  }
}

export function installPortal(create: () => PortalBinding | undefined): void {
  if (state.get().binding) return
  const binding = create()
  if (!binding) return
  state.set({ enabled: true, type: 'teleport', binding })
}

// Older hosts provide the two raw components. One also supplies the host style.
type LegacyPortal = {
  Portal: PortalBinding['Portal']
  PortalHost: ComponentType<{ name: string; style?: object }>
  PortalProvider?: PortalBinding['PortalProvider']
  hostStyle?: object
}

export function portalBinding(): PortalBinding | LegacyPortal | undefined {
  const selection = state.get()
  if (selection.type !== 'teleport') return
  if (selection.binding) return selection.binding
  const legacy = (globalThis as typeof globalThis & { __thestralui_teleport?: LegacyPortal })
    .__thestralui_teleport
  if (legacy?.Portal && legacy.PortalHost) return legacy
}
