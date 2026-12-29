import { createGlobalState } from './globalState'
import type { BurntState } from './types'

const state = createGlobalState<{ installed: boolean; binding: BurntState }>('burnt', {
  installed: false,
  binding: { enabled: false, toast: null, dismissAllAlerts: null },
})

// Retain the lazy binding across copies of the legacy setup entry without
// a separate first-import flag on the realm or an eager read of peer.enabled.
export function setupBurnt(create: () => BurntState): void {
  if (!state.get().installed) state.set({ installed: true, binding: create() })
}

export interface BurntAccessor {
  readonly isEnabled: boolean
  readonly state: BurntState
  set(newState: BurntState): void
}

export function getBurnt(): BurntAccessor {
  return {
    get isEnabled(): boolean {
      return state.get().binding.enabled
    },
    get state(): BurntState {
      return state.get().binding
    },
    set(newState: BurntState): void {
      state.set({ ...state.get(), binding: newState })
    },
  }
}
