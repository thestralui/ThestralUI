import type { MenuAction, MenuViewProps } from '../../../../contracts/src/system-ui/menus'
import type { Context } from 'react'
import type { getNativeCapabilities } from './control-mode'

export const NativeMenuContext: Context<boolean>

export type ExpoMenuAction = Omit<MenuAction, 'image' | 'subactions'> & {
  image?: unknown
  subactions?: ExpoMenuAction[]
}
export type ExpoMenuViewProps = Omit<MenuViewProps, 'actions'> & {
  actions: ExpoMenuAction[]
}

type MenuHost = ReturnType<typeof getNativeCapabilities>

export function encodeMenuItems<T extends readonly object[]>(
  platform: MenuHost['platform'],
  items: T
): T | string
export function resolveMenuRequest(
  host: MenuHost,
  request: string,
  items: readonly object[]
): Promise<void> | undefined
export function prepareMenuReturn(host: MenuHost, anchorID: string): void
