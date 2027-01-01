import type { ComponentType } from 'react'
import type { DrawerHostProps } from '@thestralui/contracts/system-ui/drawer'

export let DrawerHost: ComponentType<DrawerHostProps>

export function bindDrawer(host: typeof DrawerHost) {
  DrawerHost = host
}
