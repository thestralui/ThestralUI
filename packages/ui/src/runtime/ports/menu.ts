import type { MenuAction, MenuViewProps } from '@thestralui/contracts/system-ui/menus'
import type { getNativeCapabilities } from './control-mode'

export type ExpoMenuAction = Omit<MenuAction, 'image' | 'subactions'> & {
  image?: unknown
  subactions?: ExpoMenuAction[]
}
export type ExpoMenuViewProps = Omit<MenuViewProps, 'actions'> & {
  actions: ExpoMenuAction[]
}

type MenuHost = ReturnType<typeof getNativeCapabilities>

export let encodeMenuItems: <T extends readonly object[]>(
  platform: MenuHost['platform'],
  items: T
) => T | string

export let resolveMenuRequest: (
  host: MenuHost,
  request: string,
  items: readonly object[]
) => Promise<void> | undefined

export let prepareMenuReturn: (host: MenuHost, anchorID: string) => void

export function bindMenuNative(host: {
  encodeMenuItems: typeof encodeMenuItems
  resolveMenuRequest: typeof resolveMenuRequest
  prepareMenuReturn: typeof prepareMenuReturn
}) {
  ;({ encodeMenuItems, resolveMenuRequest, prepareMenuReturn } = host)
}
