import { DrawerWindow } from '@thestralui/web/overlay/drawer'
import { bindDrawer } from '@thestralui/ui/runtime/ports/drawer'

export function setupDrawer() {
  bindDrawer(DrawerWindow)
}
