import { getNativeCapabilities, nativeControlFailure } from '@thestralui/constants'
import React, { type ComponentType, useLayoutEffect, useRef, useState } from 'react'
import { createComposeMenu } from './expoComposeMenu.native'
import { PressBoundary } from './PressBoundary'
import type { ExpoMenuAction, ExpoMenuViewProps } from './expoUIMenuAdapter'
import { nativeControlView } from './nativeControlView'

const Interaction = nativeControlView('ContextMenu')

function menuItems(
  actions: ExpoMenuAction[],
  material: boolean
): Record<string, unknown>[] | null {
  const items: Record<string, unknown>[] = []
  for (const action of actions) {
    if (action.attributes?.hidden) continue
    // Material rows support inline sections and named symbols. Arbitrary
    // image sources still need the Compose adapter.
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

function CommandMenu({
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
}: ExpoMenuViewProps & { items: Record<string, unknown>[]; material: boolean }) {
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

type MenuHandle = { show(): void }

// Material commands do not require the Compose runtime. Resolve the optional
// Expo host only when a menu actually needs it, e.g. on a long press.
export function androidMenuView(
  load: () => ComponentType<ExpoMenuViewProps>
): ComponentType<ExpoMenuViewProps> {
  const { modules } = getNativeCapabilities()
  if (modules.ThestralMaterialControls?.commandMenus !== true) return load()
  let Host: ComponentType<ExpoMenuViewProps> | undefined
  return function ExpoFallback(props: ExpoMenuViewProps) {
    try {
      const controls = modules.ThestralMaterialControls
      Host ??=
        modules.ExpoUI && typeof controls?.systemColors === 'function'
          ? createComposeMenu(
              require('@expo/ui/jetpack-compose'),
              (dark) => controls.systemColors(dark),
              require('@expo/ui/jetpack-compose/modifiers')
            )
          : load()
    } catch {
      // The registration is shared by both controls. Report the one rendered.
    }
    if (!Host) {
      nativeControlFailure(
        props.shouldOpenOnLongPress ? 'ContextMenuRoot' : 'Menu',
        'Missing native module NativeMenuAdapter. Link the configured @expo/ui peer and rebuild the app.'
      )
      return null
    }
    return <Host {...props} />
  }
}

export function platformMenuView(
  MenuView: ComponentType<ExpoMenuViewProps & { ref?: React.Ref<MenuHandle> }>
): ComponentType<ExpoMenuViewProps> {
  const { platform, modules } = getNativeCapabilities()
  const ios = platform === 'ios'
  const material =
    platform === 'android' && modules.ThestralMaterialControls?.commandMenus === true

  function ExpoTrigger({
    width,
    dir,
    open,
    defaultOpen,
    onOpenMenu,
    onCloseMenu,
    children,
    ...props
  }: ExpoMenuViewProps & { width?: number }) {
    const [expanded, setExpanded] = useState(false)
    const [session, setSession] = useState(0)
    const menu = useRef<MenuHandle>(null)
    const initialOpen = useRef(defaultOpen)
    const programmatic = useRef(false)
    useLayoutEffect(() => {
      if (ios || !(open ?? initialOpen.current)) return
      initialOpen.current = false
      programmatic.current = true
      menu.current?.show()
      programmatic.current = false
    }, [open])
    // The Expo Android handle exposes show() only. Reset the popup session
    // before committing an external close or a declined user open request.
    if (open === false && expanded) {
      setExpanded(false)
      setSession((previous) => previous + 1)
    }

    return (
      <MenuView
        {...props}
        key={session}
        ref={ios ? undefined : menu}
        onOpenMenu={() => {
          setExpanded(true)
          if (!programmatic.current) onOpenMenu?.()
        }}
        onCloseMenu={() => {
          setExpanded(false)
          onCloseMenu?.()
        }}
      >
        {/* Compose rounds its intrinsic RNHostView width down to whole pixels.
            Give Android the measured slot so shaped titles can use the last
            fractional pixel instead of wrapping in a one-line text frame. */}
        <PressBoundary
          style={{ maxWidth: width, width: ios ? undefined : width, direction: dir }}
        >
          {children}
        </PressBoundary>
      </MenuView>
    )
  }

  return function PlatformMenu(props) {
    const [width, setWidth] = useState<number>()
    // SwiftUI's Menu lacks visibility callbacks. Observed presentations
    // need the same host as controlled ones, even for a user-driven open.
    const command = ios
      ? props.submenuPath !== undefined ||
        props.open !== undefined ||
        !!props.defaultOpen ||
        !!props.onOpenMenu ||
        !!props.onCloseMenu
      : material && (!props.shouldOpenOnLongPress || props.submenuPath !== undefined)
    const items = command ? menuItems(props.actions, material) : null
    // Expo hosts the label in another native view hierarchy, so that label
    // owns its press there. Platform commands use the enclosing boundary.
    return (
      <PressBoundary
        enabled={!!items}
        style={{
          maxWidth: '100%',
          alignSelf: 'stretch',
          alignItems: 'flex-start',
          flexShrink: 1,
          direction: props.dir,
          ...Object.assign({}, ...([props.triggerStyle] as unknown[]).flat(Infinity)),
        }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {items ? (
          <CommandMenu {...props} items={items} material={material} />
        ) : (
          <ExpoTrigger {...props} width={width} />
        )}
      </PressBoundary>
    )
  }
}
