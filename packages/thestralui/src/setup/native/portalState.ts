import { checkedRuntime } from '@thestralui/ui/runtime/runtime'
import type { PortalBinding } from '@thestralui/contracts/overlay/portal'
import type { NativePortalState } from './types'

type Selection = { state: NativePortalState; binding?: PortalBinding }

function overlay() {
  return (checkedRuntime().overlay ??= {}) as { portal?: Selection }
}

function selection(): Selection {
  return (overlay().portal ??= { state: { enabled: false, type: null } })
}

export interface PortalAccessor {
  readonly isEnabled: boolean
  readonly ready: boolean
  readonly state: NativePortalState
  set(newState: NativePortalState): void
}

export function getPortal(): PortalAccessor {
  return {
    get isEnabled(): boolean {
      return selection().state.enabled
    },
    get ready(): boolean {
      return selection().state.enabled && !!portalBinding()
    },
    get state(): NativePortalState {
      return selection().state
    },
    set(newState: NativePortalState): void {
      selection().state = newState
    },
  }
}

export function installPortal(create: () => PortalBinding | undefined): void {
  if (selection().binding) return
  const binding = create()
  if (!binding) return
  overlay().portal = { state: { enabled: true, type: 'teleport' }, binding }
}

export function portalBinding(): PortalBinding | undefined {
  const selected = selection()
  if (selected.state.type === 'teleport') return selected.binding
}
