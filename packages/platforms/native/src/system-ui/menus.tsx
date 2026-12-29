import { type ComponentType, useState } from 'react'
import type { MenuAction, MenuViewProps } from '../../../../contracts/src/system-ui/menus'

// Android can only display named symbols. Leave other image sources to the
// selected renderer without inspecting its asset handles.
type CommandAction = Omit<MenuAction, 'image' | 'subactions'> & {
  image?: unknown
  subactions?: CommandAction[]
}

export function menuItems(
  actions: CommandAction[],
  material: boolean
): Record<string, unknown>[] | null {
  const items: Record<string, unknown>[] = []
  for (const action of actions) {
    if (action.attributes?.hidden) continue
    if (material && action.image != null && typeof action.image !== 'string') return null
    const children = action.subactions && menuItems(action.subactions, material)
    if (children === null) return null
    items.push({
      id: action.id,
      title: action.title,
      type: action.subactions ? (action.displayInline ? 'section' : 'submenu') : 'action',
      systemImage: typeof action.image === 'string' ? action.image : undefined,
      state: action.state,
      disabled: action.attributes?.disabled,
      destructive: action.attributes?.destructive,
      items: children,
    })
  }
  return items
}

type CommandProps = Omit<MenuViewProps, 'actions'> & {
  items: Record<string, unknown>[]
  material: boolean
}
export function createCommandMenu(
  Interaction: ComponentType<Record<string, unknown>>
): ComponentType<CommandProps> {
  return function CommandMenu({
    open,
    defaultOpen,
    dir,
    colorScheme,
    items,
    submenuPath,
    onSubmenuChange,
    material,
    title,
    shouldOpenOnLongPress,
    onOpenMenu,
    onCloseMenu,
    onPressAction,
    children,
  }: CommandProps) {
    const [internal, setInternal] = useState(defaultOpen)
    const commands = title ? [{ id: 'title', title, type: 'section', items }] : items
    return (
      <Interaction
        mode="command"
        colorScheme={colorScheme}
        menuOpen={open ?? internal ?? false}
        {...((!material || submenuPath) && {
          menuLongPress: Boolean(shouldOpenOnLongPress),
        })}
        submenuPath={submenuPath}
        onSubmenuChange={onSubmenuChange}
        menuItems={material ? JSON.stringify(commands) : commands}
        style={{ maxWidth: '100%', flexShrink: 1, direction: dir }}
        onMenuRequest={() => {
          setInternal(true)
          onOpenMenu?.()
        }}
        onMenuDismiss={() => {
          setInternal(false)
          onCloseMenu?.()
        }}
        onMenuAction={({ nativeEvent }: { nativeEvent: { id: string } }) =>
          onPressAction?.({ nativeEvent: { event: nativeEvent.id } })
        }
      >
        {children}
      </Interaction>
    )
  }
}
