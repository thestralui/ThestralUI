import { resolveControl } from '../../constants/index'
import {
  getPortal,
  nativeControlView,
  NativePortal,
  NativePortalHost,
  NativePortalProvider,
} from '../../native/index'
import type { SelectedPortalBinding } from '@thestralui/contracts/overlay/portal'
import { createPortalRelay } from '@thestralui/native/overlay/relay'

export const PortalRelay = createPortalRelay(nativeControlView('Portal'))

// Setup can change between mounts. A provider captures selection on mount,
// while imperative queries read the current enabled state.
export const portalBinding: SelectedPortalBinding = {
  Portal: NativePortal,
  PortalHost: NativePortalHost,
  PortalProvider: NativePortalProvider,
  get preservesContext() {
    return getPortal().state.type === 'teleport'
  },
  get enabled() {
    return getPortal().isEnabled
  },
  get ready() {
    return getPortal().ready
  },
  get hasRelay() {
    const owner = resolveControl('Portal')
    return owner.kind === 'native' && owner.view === 'PortalRelayView'
  },
}
