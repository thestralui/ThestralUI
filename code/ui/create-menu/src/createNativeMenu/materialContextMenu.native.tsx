import {
  createExpoUIMenuAdapter,
  getNativeMenuAdapter,
  nativeControlView,
} from '@thestralui/native'
import { getNativeCapabilities } from '@thestralui/web'
import { useState, type ReactNode } from 'react'

type Action = {
  id: string
  title: string
  image?: unknown
  state?: 'on' | 'off'
  attributes?: { hidden?: boolean; disabled?: boolean; destructive?: boolean }
  subactions?: Action[]
  displayInline?: boolean
}

type MenuProps = {
  actions: Action[]
  children?: ReactNode
  dir?: 'ltr' | 'rtl'
  shouldOpenOnLongPress?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenMenu?: () => void
  onCloseMenu?: () => void
  onPressAction?: (event: { nativeEvent: { event: string } }) => void
}

const Interaction = nativeControlView('ContextMenu')

function MaterialContextMenu({
  actions,
  children,
  dir,
  shouldOpenOnLongPress,
  open,
  defaultOpen,
  onOpenMenu,
  onCloseMenu,
  onPressAction,
}: MenuProps) {
  const [internal, setInternal] = useState(defaultOpen ?? false)
  const [holding, setHolding] = useState(false)
  // A system context menu owns its own long press. Only a tap or an
  // imperative open needs the anchor's separate PopupMenu presentation.
  const expanded = open ?? internal
  const command = !shouldOpenOnLongPress || (expanded && !holding)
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
          items: item.subactions && items(item.subactions, disabled),
          state: item.state,
          systemImage: typeof item.image === 'string' ? item.image : undefined,
          disabled,
          destructive: item.attributes?.destructive,
        }
      })
  }
  function dismiss() {
    setHolding(false)
    setInternal(false)
    onCloseMenu?.()
  }
  return (
    <Interaction
      mode={command ? 'command' : 'context'}
      menuOpen={command && expanded}
      style={{ maxWidth: '100%', flexShrink: 1, direction: dir }}
      menuItems={JSON.stringify(items(actions))}
      onMenuRequest={() => {
        setInternal(true)
        onOpenMenu?.()
      }}
      onMenuDisplay={() => {
        if (command) return
        setHolding(true)
        onOpenMenu?.()
      }}
      onMenuDismiss={dismiss}
      onMenuAction={({ nativeEvent: { id } }: { nativeEvent: { id: string } }) => {
        if (!enabled.has(id)) return
        onPressAction?.({ nativeEvent: { event: id } })
        if (!command) dismiss()
      }}
    >
      {children}
    </Interaction>
  )
}

export function materialContextMenu() {
  const { platform, modules } = getNativeCapabilities()
  // ExpoUI is an optional peer, outside the ThestralUI control registry.
  // Loading its JS entry point before checking the link throws in Metro.
  const host = globalThis as typeof globalThis & {
    expo?: { modules?: { ExpoUI?: unknown } }
  }
  if (
    platform === 'android' &&
    modules.ThestralMaterialControls?.commandMenus === true &&
    getNativeMenuAdapter()?.name === 'expo-ui' &&
    host.expo?.modules?.ExpoUI == null
  ) {
    return createExpoUIMenuAdapter({ MenuView: MaterialContextMenu }).ContextMenu
  }
}
