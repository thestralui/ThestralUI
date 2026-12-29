import type { SelectedPortalBinding } from '../../../../contracts/src/overlay/portal'
import type { ComponentType, ReactNode } from 'react'
export const portalBinding: SelectedPortalBinding | undefined
export type PortalRelayProps = {
  portalName: string
  destination?: boolean
  passThrough?: boolean
  fill?: boolean
  children?: ReactNode
}
export const PortalRelay: ComponentType<PortalRelayProps>
