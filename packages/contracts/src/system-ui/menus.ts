// Menu and breadcrumbs send the same actions to the system, Expo UI or Zeego renderer.
import type { ComponentType, ReactNode } from 'react'

export interface MenuAction {
  id: string
  title: string
  image?: number | string | { uri: string }
  symbol?: {
    name: string
    weight?: string
    scale?: 'small' | 'medium' | 'large'
    hierarchicalColor?: string
    paletteColors?: string[]
  }
  radio?: boolean
  state?: 'on' | 'off' | 'mixed'
  preventCloseOnSelect?: boolean
  attributes?: { destructive?: boolean; disabled?: boolean; hidden?: boolean }
  subactions?: MenuAction[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?(open: boolean): void
  displayInline?: boolean
}

export interface MenuViewProps {
  actions: MenuAction[]
  submenuPath?: string[]
  onSubmenuChange?(event: { nativeEvent: { path: string[] } }): void
  open?: boolean
  defaultOpen?: boolean
  dir?: 'ltr' | 'rtl'
  colorScheme?: 'light' | 'dark'
  title?: string
  shouldOpenOnLongPress?: boolean
  preview?: ReactNode
  triggerStyle?: unknown
  onPressAction?(event: { nativeEvent: { event: string } }): void
  onOpenMenu?(): void
  onCloseMenu?(): void
  children?: ReactNode
}

export type MenuRenderer = ComponentType<MenuViewProps>
