import type { ReactNode } from 'react'
import { portalBinding } from './portalState'
import type {
  NativePortalProps,
  NativePortalHostProps,
  NativePortalProviderProps,
} from './types'

/**
 * Renders children into a teleport Portal when available.
 * Returns null when teleport is not set up (allows fallback handling by caller).
 */
export function NativePortal({
  hostName = 'root',
  children,
}: NativePortalProps): ReactNode {
  const binding = portalBinding()
  if (!binding) return null
  return <binding.Portal hostName={hostName}>{children}</binding.Portal>
}

/**
 * Renders a teleport PortalHost when available.
 * Returns null when teleport is not set up.
 */
export function NativePortalHost({ name, fill }: NativePortalHostProps): ReactNode {
  const binding = portalBinding()
  if (!binding) return null
  return <binding.PortalHost name={name} fill={fill} />
}

/**
 * Wraps children with teleport PortalProvider when available.
 * Returns children as-is when teleport is not set up.
 */
export function NativePortalProvider({ children }: NativePortalProviderProps): ReactNode {
  const PortalProvider = portalBinding()?.PortalProvider
  if (!PortalProvider) return <>{children}</>
  return <PortalProvider>{children}</PortalProvider>
}
