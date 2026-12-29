import { isAndroid, isIos, isWeb } from '../../../runtime/environment'
import { portalBinding } from '../../../runtime/overlay/provider'

/**
 * Reports whether the configured provider preserves React context.
 */
export const isTeleportEnabled = () => {
  return !!portalBinding?.enabled && portalBinding.preservesContext
}

/**
 * Check if we need to manually re-propagate React context through portals.
 * When teleport is enabled, context is automatically preserved.
 * Otherwise, on native platforms we need to manually forward context.
 */
export const needsPortalRepropagation = () => {
  if (isWeb) return false
  if (isTeleportEnabled()) return false
  // native without teleport needs repropagation
  return isAndroid || isIos
}

// web-only portal host tracking
export const allPortalHosts = new Map<string, React.ComponentRef<'span'>>()
export const portalListeners: Record<string, Set<Function>> = {}
