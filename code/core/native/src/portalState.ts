import { createGlobalState } from './globalState'
import type { PortalBinding } from './contracts/portal'
import type { NativePortalState } from './types'

type Selection = NativePortalState & { binding?: PortalBinding }

const state = createGlobalState<Selection>(`portal`, {
  enabled: false,
  type: null,
})

export interface PortalAccessor {
  readonly isEnabled: boolean
  readonly state: NativePortalState
  set(newState: NativePortalState): void
}

export function getPortal(): PortalAccessor {
  return {
    get isEnabled(): boolean {
      return state.get().enabled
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
  // Adapt and Dialog still probe for this key until their entry switch.
  ;(
    globalThis as typeof globalThis & { __thestralui_teleport?: boolean }
  ).__thestralui_teleport = true
}

export function portalBinding(): PortalBinding | undefined {
  return state.get().binding
}
