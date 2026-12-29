/**
 * Setup native portal support for ThestralUI.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import '@thestralui/native/setup-teleport'
 * ```
 *
 * This automatically detects and configures react-native-teleport for portals.
 * Falls back to legacy RN shims if teleport is not installed.
 */

import { createTeleport } from './teleport'
import { installPortal } from './portalState'

function setup(): void {
  installPortal(createTeleport)
}

setup()
