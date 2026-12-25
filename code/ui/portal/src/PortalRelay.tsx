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
