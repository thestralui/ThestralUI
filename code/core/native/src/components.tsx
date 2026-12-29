import type { ReactNode } from 'react'
import { getPortal, portalBinding } from './portalState'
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
  const state = getPortal().state
  if (state.type !== 'teleport') return null

  const { Portal } = portalBinding() ?? (globalThis as any).__thestralui_teleport
  return <Portal hostName={hostName}>{children}</Portal>
}

// Teleport measures the host itself to lay out the source's absolute children.
// An empty destination without a height leaves those children at zero size.
const fillHost = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }

/**
 * Renders a teleport PortalHost when available.
 * Returns null when teleport is not set up.
 */
export function NativePortalHost({ name, fill }: NativePortalHostProps): ReactNode {
  const state = getPortal().state
  if (state.type !== 'teleport') return null

  const binding = portalBinding()
  if (binding) return <binding.PortalHost name={name} fill={fill} />
  const { PortalHost, hostStyle } = (globalThis as any).__thestralui_teleport
  return <PortalHost name={name} style={hostStyle ?? (fill ? fillHost : undefined)} />
}

/**
 * Wraps children with teleport PortalProvider when available.
 * Returns children as-is when teleport is not set up.
 */
export function NativePortalProvider({ children }: NativePortalProviderProps): ReactNode {
  const state = getPortal().state
  if (state.type !== 'teleport') return <>{children}</>

  const { PortalProvider } = portalBinding() ?? (globalThis as any).__thestralui_teleport
  if (!PortalProvider) return <>{children}</>
  return <PortalProvider>{children}</PortalProvider>
}
