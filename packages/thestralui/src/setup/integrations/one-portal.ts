/**
 * Setup native portal support for ThestralUI with One's native portals
 * (One.UI.Portal and One.UI.PortalHost), an alternative to setup-teleport.
 *
 * Import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import '@thestralui/native/setup-one-portal'
 * ```
 */

import { createOnePortal } from './onePortal'
import { installPortal } from './portalState'

function setup(): void {
  installPortal(createOnePortal)
}

setup()
