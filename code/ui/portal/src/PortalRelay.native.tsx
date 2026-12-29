import { resolveControl } from '@thestralui/core'
import {
  getPortal,
  nativeControlView,
  NativePortal,
  NativePortalHost,
  NativePortalProvider,
} from '@thestralui/native'
import type { PortalBinding } from './contracts/portal'
import { createPortalRelay } from './relay'

export const PortalRelay = createPortalRelay(nativeControlView('Portal'))

export function hasPortalRelay() {
  const owner = resolveControl('Portal')
  return owner.kind === 'native' && owner.view === 'PortalRelayView'
}

// Setup can change between mounts. A provider captures selection on mount,
// while imperative queries read the current enabled state.
export const portalBinding: PortalBinding & { enabled: boolean } = {
  Portal: NativePortal,
  PortalHost: NativePortalHost,
  PortalProvider: NativePortalProvider,
  get preservesContext() {
    return getPortal().state.type === 'teleport'
  },
  get enabled() {
    return getPortal().state.enabled
  },
}
