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

// Teleport measures the host itself to lay out the source's absolute children.
// An empty destination without a height leaves those children at zero size.
const fillHost = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }

/**
 * Renders a teleport PortalHost when available.
 * Returns null when teleport is not set up.
 */
export function NativePortalHost({ name, fill }: NativePortalHostProps): ReactNode {
  const binding = portalBinding()
  if (!binding) return null
  if ('preservesContext' in binding) return <binding.PortalHost name={name} fill={fill} />
  const { PortalHost, hostStyle } = binding
  return <PortalHost name={name} style={hostStyle ?? (fill ? fillHost : undefined)} />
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
