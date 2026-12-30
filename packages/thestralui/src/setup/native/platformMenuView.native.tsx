import { getNativeCapabilities, nativeControlFailure } from '../constants/index'
import React, { type ComponentType, useLayoutEffect, useRef, useState } from 'react'
import { createComposeMenu } from './expoComposeMenu.native'
import { PressBoundary } from './PressBoundary'
import type { ExpoMenuViewProps } from './expoUIMenuAdapter'
import { nativeControlView } from './nativeControlView'

import { createCommandMenu, menuItems } from '@thestralui/native/system-ui/menus'

const CommandMenu = createCommandMenu(nativeControlView('ContextMenu'))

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
      const { loadComposeMenu } =
        require('@thestralui/expo-ui/compose-menu.native') as typeof import('@thestralui/expo-ui/compose-menu.native')
      const controls = modules.ThestralMaterialControls
      Host ??=
        modules.ExpoUI && typeof controls?.systemColors === 'function'
          ? loadComposeMenu(createComposeMenu, (dark) => controls.systemColors(dark))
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
