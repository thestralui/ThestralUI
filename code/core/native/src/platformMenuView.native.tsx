import { getNativeCapabilities } from '@thestralui/constants'
import React, { type ComponentType, useLayoutEffect, useRef, useState } from 'react'
import { PressBoundary } from './PressBoundary'
import type { ExpoMenuAction, ExpoMenuViewProps } from './expoUIMenuAdapter'
import { nativeControlView } from './nativeControlView'

const Interaction = nativeControlView('ContextMenu')

function menuItems(actions: ExpoMenuAction[]): Record<string, unknown>[] {
  return actions
    .filter((action) => !action.attributes?.hidden)
    .map((action) => ({
      id: action.id,
      title: action.title,
      type: action.subactions ? (action.displayInline ? 'section' : 'submenu') : 'action',
      systemImage: typeof action.image === 'string' ? action.image : undefined,
      state: action.state,
      disabled: action.attributes?.disabled,
      destructive: action.attributes?.destructive,
      items: action.subactions && menuItems(action.subactions),
    }))
}

function CommandMenu({
  open,
  defaultOpen,
  dir,
  actions,
  title,
  shouldOpenOnLongPress,
  onOpenMenu,
  onCloseMenu,
  onPressAction,
  children,
}: ExpoMenuViewProps) {
  const [internal, setInternal] = useState(defaultOpen)
  const items = menuItems(actions)
  return (
    <Interaction
      mode="command"
      menuOpen={open ?? internal ?? false}
      menuLongPress={Boolean(shouldOpenOnLongPress)}
      menuItems={title ? [{ id: 'title', title, type: 'section', items }] : items}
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

export function platformMenuView(
  MenuView: ComponentType<ExpoMenuViewProps & { ref?: React.Ref<MenuHandle> }>
): ComponentType<ExpoMenuViewProps> {
  const ios = getNativeCapabilities().platform === 'ios'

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
    const command = ios && (props.open !== undefined || !!props.defaultOpen)
    // Expo hosts the label in another native view hierarchy, so that label
    // owns its press there. UIKit commands use the enclosing boundary.
    return (
      <PressBoundary
        enabled={command}
        style={{
          maxWidth: '100%',
          alignSelf: 'stretch',
          alignItems: 'flex-start',
          flexShrink: 1,
          direction: props.dir,
        }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {command ? <CommandMenu {...props} /> : <ExpoTrigger {...props} width={width} />}
      </PressBoundary>
    )
  }
}
