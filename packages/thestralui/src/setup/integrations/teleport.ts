import { createTeleport } from '@thestralui/teleport/index'
import { installPortal } from '../native/portalState'

export function setupTeleport(): void {
  installPortal(createTeleport)
}
