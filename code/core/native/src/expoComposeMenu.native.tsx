import React, { useImperativeHandle, useMemo, useRef, useState } from 'react'
import { useColorScheme, usePressability, type ImageSourcePropType } from 'react-native'
import { PressBoundary } from './PressBoundary'
import type { ExpoMenuAction, ExpoMenuViewProps } from './expoUIMenuAdapter'

type MenuColors = {
  systemLabel: string
  systemSecondaryLabel: string
  systemSecondarySurface: string
}

// Match Expo's edge-to-edge popup positioning near the bottom system bar.
const popupProperties = { clippingEnabled: false }

type ComposeMenuProps = ExpoMenuViewProps & { ref?: React.Ref<{ show(): void }> }

// The community menu doesn't expose its container and resets the slot text
// style. Use the same Compose primitives with the app's Material surface roles
// and DropdownMenuItem's labelLarge typography, including in nested menus.
export function createComposeMenu(
  compose: typeof import('@expo/ui/jetpack-compose'),
  systemColors: (dark: boolean) => MenuColors
): React.ComponentType<ComposeMenuProps> {
  const {
    DropdownMenu,
    DropdownMenuItem,
    HorizontalDivider,
    Host,
    Icon,
    RNHostView,
    Text,
    useMaterialColors,
  } = compose

  function Item({
    action,
    colors,
    select,
  }: {
    action: ExpoMenuAction
    colors: MenuColors & { error: string }
    select: (id: string) => void
  }) {
    const [expanded, setExpanded] = useState(false)
    const { attributes, image, subactions, state } = action
    if (attributes?.hidden) return null
    function selectChild(id: string) {
      setExpanded(false)
      select(id)
    }
    const children = subactions?.map((child) => (
      <Item key={child.id} action={child} colors={colors} select={selectChild} />
    ))
    if (children?.length && action.displayInline) {
      return (
        <>
          <HorizontalDivider />
          {children}
          <HorizontalDivider />
        </>
      )
    }
    // Material 3 uses onSurface at 38% opacity for disabled menu content.
    const disabled = colors.systemLabel + '61'
    const row = (
      <DropdownMenuItem
        enabled={!attributes?.disabled}
        elementColors={{
          textColor: attributes?.destructive ? colors.error : colors.systemLabel,
          leadingIconColor: attributes?.destructive
            ? colors.error
            : colors.systemSecondaryLabel,
          trailingIconColor: colors.systemSecondaryLabel,
          disabledTextColor: disabled,
          disabledLeadingIconColor: disabled,
          disabledTrailingIconColor: disabled,
        }}
        onClick={() => {
          if (attributes?.disabled) return
          if (children?.length) setExpanded(true)
          else select(action.id)
        }}
      >
        <DropdownMenuItem.Text>
          <Text style={{ typography: 'labelLarge' }}>{action.title}</Text>
        </DropdownMenuItem.Text>
        {image != null && typeof image !== 'string' && (
          <DropdownMenuItem.LeadingIcon>
            <Icon source={image as ImageSourcePropType} size={24} />
          </DropdownMenuItem.LeadingIcon>
        )}
        {state === 'on' && (
          <DropdownMenuItem.TrailingIcon>
            <Text style={{ typography: 'labelLarge' }}>✓</Text>
          </DropdownMenuItem.TrailingIcon>
        )}
      </DropdownMenuItem>
    )
    if (!children?.length) return row
    return (
      <DropdownMenu
        expanded={expanded}
        onDismissRequest={() => setExpanded(false)}
        properties={popupProperties}
        color={colors.systemSecondarySurface}
      >
        <DropdownMenu.Trigger>{row}</DropdownMenu.Trigger>
        <DropdownMenu.Items>{children}</DropdownMenu.Items>
      </DropdownMenu>
    )
  }

  return function ComposeMenu({
    ref,
    actions,
    children,
    onOpenMenu,
    onCloseMenu,
    onPressAction,
    shouldOpenOnLongPress,
  }) {
    const [expanded, setExpanded] = useState(false)
    const visible = useRef(false)
    const dark = useColorScheme() === 'dark'
    const { error } = useMaterialColors()
    const colors = useMemo(() => ({ ...systemColors(dark), error }), [dark, error])
    function show() {
      if (visible.current) return
      visible.current = true
      setExpanded(true)
      onOpenMenu?.()
    }
    function dismiss() {
      if (!visible.current) return
      visible.current = false
      setExpanded(false)
      onCloseMenu?.()
    }
    function select(event: string) {
      onPressAction?.({ nativeEvent: { event } })
      dismiss()
    }
    useImperativeHandle(ref, () => ({ show }))
    const handlers = usePressability({
      onLongPress: shouldOpenOnLongPress ? show : undefined,
      onPress: shouldOpenOnLongPress ? undefined : show,
      android_disableSound: true,
    })
    return (
      <Host matchContents>
        <DropdownMenu
          expanded={expanded}
          onDismissRequest={dismiss}
          properties={popupProperties}
          color={colors.systemSecondarySurface}
        >
          <DropdownMenu.Trigger>
            <RNHostView matchContents>
              <PressBoundary
                enabled={false}
                accessible={false}
                focusable={false}
                {...handlers}
              >
                {children}
              </PressBoundary>
            </RNHostView>
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {actions.map((action) => (
              <Item key={action.id} action={action} colors={colors} select={select} />
            ))}
          </DropdownMenu.Items>
        </DropdownMenu>
      </Host>
    )
  }
}
