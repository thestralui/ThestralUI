import type { ReactNode } from 'react'

export type Action = {
  id: string
  title: string
  image?: unknown
  state?: 'on' | 'off' | 'mixed'
  attributes?: { hidden?: boolean; disabled?: boolean; destructive?: boolean }
  subactions?: Action[]
  displayInline?: boolean
}

export type MenuProps = {
  title?: string
  actions: Action[]
  submenuPath?: string[]
  onSubmenuChange?: (event: { nativeEvent: { path: string[] } }) => void
  children?: ReactNode
  dir?: 'ltr' | 'rtl'
  colorScheme?: 'light' | 'dark'
  shouldOpenOnLongPress?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenMenu?: () => void
  onCloseMenu?: () => void
  onPressAction?: (event: { nativeEvent: { event: string } }) => void
}

// Only a button-owned menu takes callbacks. Interaction hosts receive data
// and deliver an id so the bridge never has to serialize a function.
export function menuActions(actions: Action[], select?: (id: string) => void) {
  const enabled = new Set<string>()
  function items(entries: Action[], locked = false): object[] {
    return entries
      .filter((item) => !item.attributes?.hidden)
      .map((item) => {
        const disabled = locked || !!item.attributes?.disabled
        if (!disabled && !item.subactions) enabled.add(item.id)
        return {
          id: item.id,
          title: item.title,
          type: item.subactions ? (item.displayInline ? 'section' : 'submenu') : 'action',
          state: item.state,
          systemImage: typeof item.image === 'string' ? item.image : undefined,
          disabled,
          destructive: item.attributes?.destructive,
          ...(item.subactions
            ? { items: items(item.subactions, disabled) }
            : select && { onPress: () => select(item.id) }),
        }
      })
  }
  return { entries: items(actions), enabled }
}
