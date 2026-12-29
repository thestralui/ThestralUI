import React, {
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useColorScheme, usePressability, type ImageSourcePropType } from 'react-native'
import type { ExpoMenuAction, ExpoMenuViewProps } from './menu'

type Trigger = React.ComponentType<
  import('react-native').ViewProps & { enabled?: boolean }
>

type MenuColors = {
  systemLabel: string
  systemSecondaryLabel: string
  systemSecondarySurface: string
}

// Match Expo's edge-to-edge popup positioning near the bottom system bar.
const popupProperties = { clippingEnabled: false }

// Compose renders state indicators in the trailing icon slot.
const stateGlyphs = { mixed: '−', on: '✓' }

type ComposeMenuProps = ExpoMenuViewProps & { ref?: React.Ref<{ show(): void }> }

// The community menu doesn't expose its container and resets the slot text
// style. Use the same Compose primitives with the app's Material surface roles
// and DropdownMenuItem's labelLarge typography, including in nested menus.
export type ComposeMenuFactory = (
  compose: typeof import('@expo/ui/jetpack-compose'),
  systemColors: (dark: boolean) => MenuColors,
  modifiers?: Pick<
    typeof import('@expo/ui/jetpack-compose/modifiers'),
    'toggleable' | 'selectableGroup'
  >
) => React.ComponentType<ComposeMenuProps>

export function loadComposeMenu(
  createMenu: ComposeMenuFactory,
  systemColors: (dark: boolean) => MenuColors
): React.ComponentType<ComposeMenuProps> | undefined {
  try {
    return createMenu(
      require('@expo/ui/jetpack-compose'),
      systemColors,
      require('@expo/ui/jetpack-compose/modifiers')
    )
  } catch {
    return undefined
  }
}

export function composeMenu(
  PressBoundary: Trigger,
  ...args: Parameters<ComposeMenuFactory>
): React.ComponentType<ComposeMenuProps> {
  const [compose, systemColors, modifiers] = args
  const {
    Column,
    DropdownMenu,
    DropdownMenuItem,
    HorizontalDivider,
    Host,
    Icon,
    RNHostView,
    Text,
    useMaterialColors,
  } = compose

  function rows(
    actions: ExpoMenuAction[],
    colors: MenuColors & { error: string },
    select: (id: string, keepOpen?: boolean) => void
  ) {
    const visible = actions.filter((action) => !action.attributes?.hidden)
    return visible.map((action, index) => (
      <React.Fragment key={action.id}>
        {index > 0 && (action.displayInline || visible[index - 1].displayInline) && (
          <HorizontalDivider />
        )}
        <Item action={action} colors={colors} select={select} />
      </React.Fragment>
    ))
  }

  function Item({
    action,
    colors,
    select,
  }: {
    action: ExpoMenuAction
    colors: MenuColors & { error: string }
    select: (id: string, keepOpen?: boolean) => void
  }) {
    const [internal, setInternal] = useState(action.defaultOpen ?? false)
    const expanded = action.open ?? internal
    function setExpanded(value: boolean) {
      if (action.open === undefined) setInternal(value)
      if (value !== expanded) action.onOpenChange?.(value)
    }
    const { attributes, image, subactions, state } = action
    if (attributes?.hidden) return null
    function selectChild(id: string, keepOpen?: boolean) {
      if (!keepOpen) setExpanded(false)
      select(id, keepOpen)
    }
    const children = subactions && rows(subactions, colors, selectChild)
    if (children?.length && action.displayInline) {
      const content = (
        <>
          {action.title && (
            <Text style={{ typography: 'labelMedium' }}>{action.title}</Text>
          )}
          {children}
        </>
      )
      return modifiers && subactions?.some((child) => child.radio) ? (
        <Column modifiers={[modifiers.selectableGroup()]}>{content}</Column>
      ) : (
        content
      )
    }
    // Material 3 uses onSurface at 38% opacity for disabled menu content.
    const disabled = colors.systemLabel + '61'
    function activate() {
      if (attributes?.disabled) return
      if (children?.length) setExpanded(true)
      else select(action.id, action.preventCloseOnSelect)
    }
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
        onClick={activate}
        modifiers={
          state && modifiers && !attributes?.disabled
            ? [
                modifiers.toggleable(state === 'on', activate, {
                  role: action.radio ? 'radioButton' : 'checkbox',
                }),
              ]
            : undefined
        }
      >
        <DropdownMenuItem.Text>
          <Text style={{ typography: 'labelLarge' }}>{action.title}</Text>
        </DropdownMenuItem.Text>
        {image != null && typeof image !== 'string' && (
          <DropdownMenuItem.LeadingIcon>
            <Icon source={image as ImageSourcePropType} size={24} />
          </DropdownMenuItem.LeadingIcon>
        )}
        {(state === 'on' || state === 'mixed') && (
          <DropdownMenuItem.TrailingIcon>
            <Text style={{ typography: 'labelLarge' }}>{stateGlyphs[state]}</Text>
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
    colorScheme,
    ref,
    actions,
    title,
    children,
    onOpenMenu,
    onCloseMenu,
    onPressAction,
    shouldOpenOnLongPress,
  }) {
    const [expanded, setExpanded] = useState(false)
    const visible = useRef(false)
    const close = useRef(onCloseMenu)
    useLayoutEffect(() => {
      close.current = onCloseMenu
    }, [onCloseMenu])
    useLayoutEffect(
      () => () => {
        if (visible.current) {
          visible.current = false
          close.current?.()
        }
      },
      []
    )
    const deviceScheme = useColorScheme()
    const dark = (colorScheme ?? deviceScheme) === 'dark'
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
    function select(event: string, keepOpen?: boolean) {
      onPressAction?.({ nativeEvent: { event } })
      if (!keepOpen) dismiss()
    }
    useImperativeHandle(ref, () => ({ show }))
    const handlers = usePressability({
      onLongPress: shouldOpenOnLongPress ? show : undefined,
      onPress: shouldOpenOnLongPress ? undefined : show,
      android_disableSound: true,
    })
    return (
      <Host matchContents colorScheme={colorScheme}>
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
            {title && <Text style={{ typography: 'labelMedium' }}>{title}</Text>}
            {rows(actions, colors, select)}
          </DropdownMenu.Items>
        </DropdownMenu>
      </Host>
    )
  }
}
