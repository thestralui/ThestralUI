import type { PortalBinding } from '@thestralui/contracts/overlay/portal'

export let relocate: NonNullable<PortalBinding['relocate']>

export function bindRuntimeOverlayRelocate(host: { relocate: typeof relocate }) {
  ;({ relocate } = host)
}
