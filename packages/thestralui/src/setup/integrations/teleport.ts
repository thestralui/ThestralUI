/**
 * Setup native portal support for ThestralUI.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import './teleport'
 * ```
 *
 * This automatically detects and configures react-native-teleport for portals.
 * Falls back to legacy RN shims if teleport is not installed.
 */

import { createTeleport } from '@thestralui/teleport/index'
import { installPortal } from '../native/portalState'

export function setupTeleport(): void {
  installPortal(createTeleport)
}
