import type { PortalBinding } from '../../../../contracts/src/overlay/portal'
import type { ComponentType, ReactNode } from 'react'
export const portalBinding: (PortalBinding & { enabled: boolean }) | undefined
export function hasPortalRelay(): boolean
export type PortalRelayProps = {
  portalName: string
  destination?: boolean
  passThrough?: boolean
  fill?: boolean
  children?: ReactNode
}
export const PortalRelay: ComponentType<PortalRelayProps>
