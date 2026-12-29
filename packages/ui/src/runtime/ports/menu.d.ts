import type { MenuAction, MenuViewProps } from '../../../../contracts/src/system-ui/menus'
import type { Context } from 'react'

export const NativeMenuContext: Context<boolean>

export type ExpoMenuAction = Omit<MenuAction, 'image' | 'subactions'> & {
  image?: unknown
  subactions?: ExpoMenuAction[]
}
export type ExpoMenuViewProps = Omit<MenuViewProps, 'actions'> & {
  actions: ExpoMenuAction[]
}
