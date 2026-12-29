import { resolveControl, MessageProvider, useMessages } from '@thestralui/core'
import { isTeleportEnabled, PortalHost, PortalItem } from '@thestralui/portal'
import { bindAdaptContent } from './nativeContent'

// A configured portal can precede the actual provider in older host builds.
// Keep the live-slot fallback until the adapter reports readiness itself.
function placement() {
  const linked = resolveControl('Portal')
  if (!isTeleportEnabled()) {
    return linked.kind === 'native' && linked.view === 'PortalRelayView'
      ? 'relay'
      : 'replay'
  }
  return '__thestralui_teleport' in globalThis ? 'linked' : 'replay'
}

export const useAdaptContent = bindAdaptContent(
  useMessages,
  MessageProvider,
  PortalHost,
  PortalItem,
  placement
)
