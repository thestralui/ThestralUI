import { encodeMenuItems } from '../../../runtime/ports/menu'
import { usesSystemMenuView } from '../../../runtime/ports/conventions'
import {
  createExpoUIMenuAdapter,
  getNativeMenuAdapter,
  nativeControlView,
  type NativeMenuModule,
} from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useState } from 'react'

import { menuActions, type MenuProps } from './menu-actions'

const Interaction = nativeControlView('ContextMenu')

function MaterialContextMenu({
  actions,
  submenuPath,
  onSubmenuChange,
  children,
  dir,
  colorScheme,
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
  const command = !!submenuPath || !shouldOpenOnLongPress || (expanded && !holding)
  const { entries, enabled } = menuActions(actions)
  function dismiss() {
    setHolding(false)
    setInternal(false)
    onCloseMenu?.()
  }
  return (
    <Interaction
      mode={command ? 'command' : 'context'}
      colorScheme={colorScheme}
      {...(submenuPath && {
        submenuPath,
        onSubmenuChange,
        menuLongPress: !!shouldOpenOnLongPress,
      })}
      menuOpen={command && expanded}
      style={{ maxWidth: '100%', flexShrink: 1, direction: dir }}
      menuItems={encodeMenuItems('android', entries)}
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

export function materialContextMenu(): NativeMenuModule | undefined {
  const { platform, modules } = getNativeCapabilities()
  if (
    platform === 'android' &&
    modules.ThestralMaterialControls?.commandMenus === true &&
    usesSystemMenuView(getNativeMenuAdapter()?.name) &&
    modules.ExpoUI == null
  ) {
    return createExpoUIMenuAdapter({ MenuView: MaterialContextMenu }).ContextMenu
  }
}
