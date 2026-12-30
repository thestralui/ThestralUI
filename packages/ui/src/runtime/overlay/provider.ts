import type { SelectedPortalBinding } from '@thestralui/contracts/overlay/portal'
import type { ComponentType, ReactNode } from 'react'

export let portalBinding: SelectedPortalBinding | undefined

export type PortalRelayProps = {
  portalName: string
  destination?: boolean
  passThrough?: boolean
  fill?: boolean
  children?: ReactNode
}

export let PortalRelay: ComponentType<PortalRelayProps>

export function bindRuntimeOverlayProvider(host: {
  portalBinding: typeof portalBinding
  PortalRelay: typeof PortalRelay
}) {
  ;({ portalBinding, PortalRelay } = host)
}
