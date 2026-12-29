import { resolveControl } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { createPortalRelay } from './relay'

export const PortalRelay = createPortalRelay(nativeControlView('Portal'))

export function hasPortalRelay() {
  const owner = resolveControl('Portal')
  return owner.kind === 'native' && owner.view === 'PortalRelayView'
}
