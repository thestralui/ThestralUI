import { usesSystemMenuView } from '../../../runtime/ports/conventions'
import {
  createExpoUIMenuAdapter,
  getNativeMenuAdapter,
  nativeControlView,
  type NativeMenuModule,
  PressBoundary,
} from '../../../styling/ports/native-controls'
import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { cloneElement, isValidElement, useRef, useState, type ReactNode } from 'react'
import { menuActions, type MenuProps } from './menu-actions'

const Interaction = nativeControlView('ContextMenu')

function UIKitMenu({
  actions,
  submenuPath,
  onSubmenuChange,
  title,
  children,
  dir,
  shouldOpenOnLongPress,
  onOpenMenu,
  onCloseMenu,
  onPressAction,
}: MenuProps) {
  const [expanded, setExpanded] = useState(false)
  function select(id: string) {
    if (enabled.has(id)) onPressAction?.({ nativeEvent: { event: id } })
  }
  // UIKit can keep a menu on screen across a row update and deliver an
  // action after willEndFor. Keep that presentation until the next display.
  const presented = useRef<{ select: typeof select; close: typeof onCloseMenu } | null>(
    null
  )
  const showing = useRef(false)
  const { entries, enabled } = menuActions(
    actions,
    shouldOpenOnLongPress || submenuPath ? undefined : select
  )
  const menu = title ? [{ id: 'title', title, type: 'section', items: entries }] : entries
  return (
    <PressBoundary style={{ maxWidth: '100%', flexShrink: 1, direction: dir }}>
      {shouldOpenOnLongPress || submenuPath ? (
        <Interaction
          mode={shouldOpenOnLongPress ? 'context' : 'command'}
          submenuPath={submenuPath}
          onSubmenuChange={onSubmenuChange}
          menuOpen={expanded}
          onMenuRequest={() => setExpanded(true)}
          menuItems={menu}
          style={{ maxWidth: '100%', flexShrink: 1 }}
          onMenuDisplay={() => {
            // UIEditMenuInteraction reloads its actions on each level change.
            // The new rows belong to the same root presentation.
            presented.current = { select, close: onCloseMenu }
            if (showing.current) return
            showing.current = true
            onOpenMenu?.()
          }}
          onMenuDismiss={() => {
            showing.current = false
            setExpanded(false)
            presented.current?.close?.()
          }}
          onMenuAction={({ nativeEvent }: { nativeEvent: { id: string } }) =>
            presented.current?.select(nativeEvent.id)
          }
        >
          {children}
        </Interaction>
      ) : (
        isValidElement<Record<string, unknown>>(children) &&
        cloneElement(children, {
          menu,
          menuTrigger: 'press',
          onMenuOpenChange: (open: boolean) => (open ? onOpenMenu : onCloseMenu)?.(),
        })
      )}
    </PressBoundary>
  )
}

let adapter: ReturnType<typeof createExpoUIMenuAdapter> | undefined
function systemAdapter() {
  return (adapter ??= createExpoUIMenuAdapter({ MenuView: UIKitMenu }))
}

// Let the actual UIButton own its pull-down menu. A SwiftUI Menu around a
// hosted UIButton anchors to the surrounding touch area instead of its face.
export function uiKitMenu(
  trigger: ReactNode,
  longPress: boolean
): NativeMenuModule | undefined {
  const { modules } = getNativeCapabilities()
  if (!usesSystemMenuView(getNativeMenuAdapter()?.name)) return
  if (longPress) {
    if (modules.ThestralInteraction?.contextMenuEvents) return systemAdapter().ContextMenu
    return
  }
  if (!modules.ThestralGlass?.buttonMenus || !isThestralUIElement(trigger)) return
  const name = trigger.type.staticConfig.displayName
  if (
    !trigger.props.menu &&
    ((name === 'GlassButton' &&
      (!('adaptiveGlass' in trigger.type) ||
        shouldRenderNativePlatform(trigger.props.native, true) === 'ios')) ||
      (name === 'ButtonFrame' &&
        shouldRenderNativePlatform(trigger.props.native) === 'ios'))
  )
    return systemAdapter().Menu
}
