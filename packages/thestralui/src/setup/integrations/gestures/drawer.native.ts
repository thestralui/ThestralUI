import { DrawerWindow } from '@thestralui/native/system-ui/drawer'
import { bindDrawer } from '@thestralui/ui/runtime/ports/drawer'

export function setupDrawer() {
  bindDrawer(DrawerWindow)
}
