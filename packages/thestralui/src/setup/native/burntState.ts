import { checkedRuntime } from '@thestralui/ui/runtime/runtime'
import type { BurntState } from './types'

function state() {
  const system = (checkedRuntime().systemUi ??= {})
  return (system.burnt ??= {
    installed: false,
    binding: { enabled: false, toast: null, dismissAllAlerts: null },
  }) as { installed: boolean; binding: BurntState }
}

// Retain the lazy binding across copies of the legacy setup entry without
// a separate first-import flag on the realm or an eager read of peer.enabled.
export function setupBurnt(create: () => BurntState): void {
  const owner = state()
  if (owner.installed) return
  owner.binding = create()
  owner.installed = true
}

export interface BurntAccessor {
  readonly isEnabled: boolean
  readonly state: BurntState
  set(newState: BurntState): void
}

export function getBurnt(): BurntAccessor {
  return {
    get isEnabled(): boolean {
      return state().binding.enabled
    },
    get state(): BurntState {
      return state().binding
    },
    set(newState: BurntState): void {
      state().binding = newState
    },
  }
}
