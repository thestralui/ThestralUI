/**
 * Setup native portal support for ThestralUI with One's native portals
 * (One.UI.Portal and One.UI.PortalHost), an alternative to setup-teleport.
 *
 * Import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import './one-portal'
 * ```
 */

import { createOnePortal } from '@thestralui/one-portal/index'
import { installPortal } from '../native/portalState'

export function setupOnePortal(): void {
  installPortal(createOnePortal)
}
