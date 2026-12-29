import type { PortalBinding } from './contracts/portal'
import type { ReactNode } from 'react'

export type PortalRelayProps = {
  portalName: string
  destination?: boolean
  passThrough?: boolean
  fill?: boolean
  children?: ReactNode
}

export function hasPortalRelay() {
  return false
}

export function PortalRelay(_props: PortalRelayProps) {
  return null
}

// A browser portal goes to the owning document, not a provider-backed host.
export const portalBinding: (PortalBinding & { enabled: boolean }) | undefined = undefined
