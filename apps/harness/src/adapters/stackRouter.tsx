import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentType,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
} from 'react'
import type {
  SearchBarCommands,
  SearchBarProps,
} from '@thestralui/react-native-screens/navigation'
import type { SFSymbol } from './tabRouter'
import type {
  NavigationStackHosts,
  NavigationItem,
} from '@thestralui/private-ui/navigation-stack'
import type { useNativeNavigationTheme } from '@thestralui/private-ui/navigation-theme'

type Host<Props = object> = ComponentType<PropsWithChildren<Props>>
type FontStyle = { color?: string }
type TintStyle = { color?: string; backgroundColor?: string; shadowColor?: 'transparent' }
type Action = {
  icon?: SFSymbol
  disabled?: boolean
  onPress?: () => void
}
type ToolbarHost = Host<{
  placement: 'left' | 'right' | 'bottom'
  tintColor?: string
}> & {
  Button: Host<
    Action & {
      style?: FontStyle
      accessibilityLabel: string
      selected?: boolean
      separateBackground?: boolean
      hidesSharedBackground?: boolean
    }
  >
  Menu: Host<{
    disabled?: boolean
    style?: FontStyle
    title: string
    accessibilityLabel: string
    icon?: SFSymbol
  }>
  MenuAction: Host<Action & { isOn?: boolean }>
  Spacer: Host<{ sharesBackground: boolean }>
  View?: ComponentType<{ hidesSharedBackground: boolean; children: ReactElement }>
}
type ScreenHost = Host<{ name?: string; options?: { title: string } }> & {
  BackButton: ComponentType<{
    hidden: boolean
    displayMode?: 'minimal'
    children?: string
  }>
}

export interface ExpoStackHosts {
  Stack: Host<{
    activityEnabled: number
    screenLayout?: (props: { children: ReactElement }) => ReactElement
    screenOptions: {
      headerShown: boolean
      gestureEnabled: boolean
      animation: 'none' | 'fade' | 'default'
    }
  }> & {
    Screen: ScreenHost
    Header: Host<{ style: TintStyle; transparent?: boolean }>
    Title: Host<{
      style?: FontStyle
      largeStyle?: FontStyle
      large: boolean
      asChild?: boolean
    }>
    Toolbar: ToolbarHost
    SearchBar: ComponentType<SearchBarProps>
  }
  ThemeProvider: ComponentType<{
    value: ReturnType<typeof useNativeNavigationTheme>['theme']
    children: ReactNode
  }>
  useIsFirstRoute: () => boolean
  useIsFocused: () => boolean
}

// React preserves a route tree by component identity. The same pair of router
// components can arrive in a new object with different route hooks on each render.
type Views = Omit<NavigationStackHosts, 'useIsFocused' | 'useIsFirstRoute'>
const stacks = new WeakMap<object, WeakMap<object, Views>>()

export function createStackAdapter({
  Stack,
  ThemeProvider,
  useIsFocused,
  useIsFirstRoute,
}: ExpoStackHosts): NavigationStackHosts {
  let providers = stacks.get(Stack)
  if (!providers) stacks.set(Stack, (providers = new WeakMap()))
  let views = providers.get(ThemeProvider)
  if (!views) {
    views = createStackViews(Stack, ThemeProvider)
    providers.set(ThemeProvider, views)
  }
  return { ...views, useIsFocused, useIsFirstRoute }
}

function createStackViews(
  Stack: ExpoStackHosts['Stack'],
  ThemeProvider: ExpoStackHosts['ThemeProvider']
): Views {
  // Header placement inspects the direct child types to create UIBarButtonItems.
  function nativeItem(
    {
      Portrait,
      liquidGlassActive,
    }:
      | React.ComponentProps<NavigationStackHosts['Toolbar']>
      | React.ComponentProps<NavigationStackHosts['Header']>,
    item: NavigationItem
  ) {
    if ('portrait' in item && item.portrait && Stack.Toolbar.View) {
      return (
        <Stack.Toolbar.View key={item.id} hidesSharedBackground={liquidGlassActive}>
          <Portrait action={item} />
        </Stack.Toolbar.View>
      )
    }
    if ('control' in item) {
      const Host = Stack.Toolbar.View
      if (!Host)
        throw new Error('A custom navigation control requires Stack.Toolbar.View.')
      return (
        <Host key={item.id} hidesSharedBackground={liquidGlassActive}>
          {item.control}
        </Host>
      )
    }
    if ('actions' in item)
      return (
        <Stack.Toolbar.Menu
          key={item.id}
          disabled={item.disabled}
          title={item.label}
          accessibilityLabel={item.label}
          icon={item.systemImage as SFSymbol | undefined}
        >
          {item.actions.map((action) => (
            <Stack.Toolbar.MenuAction
              key={action.id}
              icon={action.systemImage as SFSymbol | undefined}
              disabled={action.disabled}
              isOn={action.selected}
              onPress={action.onPress}
            >
              {action.label}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      )
    return (
      <Stack.Toolbar.Button
        key={item.id}
        accessibilityLabel={item.label}
        icon={
          item.value !== undefined
            ? undefined
            : (item.systemImage as SFSymbol | undefined)
        }
        separateBackground={(liquidGlassActive && item.value !== undefined) || undefined}
        hidesSharedBackground={liquidGlassActive ? item.hidesSharedBackground : undefined}
        disabled={item.disabled}
        selected={item.selected}
        onPress={item.onPress}
      >
        {item.value ?? item.content?.title ?? item.label}
      </Stack.Toolbar.Button>
    )
  }

  return {
    Navigator({ theme, screens, layout, transition }) {
      return (
        <ThemeProvider value={theme}>
          <Stack
            activityEnabled={1}
            screenLayout={layout}
            screenOptions={{
              headerShown: false,
              gestureEnabled: true,
              animation: transition,
            }}
          >
            {screens?.map((name) => (
              <Stack.Screen name={name} key={name} />
            ))}
          </Stack>
        </ThemeProvider>
      )
    },
    Header(props) {
      const { first, focused, Portrait } = props
      const leading =
        first && props.back && !props.hideBackButton
          ? [{ ...props.back, systemImage: 'xmark' as const }, ...(props.leading ?? [])]
          : props.leading
      const headerStyle = useMemo(
        () => ({
          ...(props.foregroundColor && { color: props.foregroundColor }),
          ...(props.backgroundColor && { backgroundColor: props.backgroundColor }),
        }),
        [props.foregroundColor, props.backgroundColor]
      )
      const last = props.trailing?.at(-1)
      const pinned = last && 'portrait' in last && last.portrait ? last : undefined
      const trailing = pinned ? props.trailing?.slice(0, -1) : props.trailing
      const routeTitle = props.historyTitle ?? props.title
      const largeTitle = props.titlePlacement === 'content' || !!props.largeTitle
      // A custom title adds a center subview that can unmount during header layout.
      // Even transparent text changes the iOS scroll edge, so leave the native title
      // empty over the photo and restore its name for the back menu on blur.
      const title = props.title || (focused ? '' : routeTitle)
      const titleColor =
        !props.title && routeTitle ? 'transparent' : props.foregroundColor
      const titleStyle = useMemo(
        () => (titleColor ? { color: titleColor } : undefined),
        [titleColor]
      )
      const historyOptions = useMemo(
        () => (routeTitle ? { title: routeTitle } : undefined),
        [routeTitle]
      )
      return (
        <>
          <Stack.Header
            style={headerStyle}
            transparent={props.backgroundColor ? true : undefined}
          />
          {historyOptions && <Stack.Screen options={historyOptions} />}
          <Stack.Title style={titleStyle} largeStyle={titleStyle} large={largeTitle}>
            {title}
          </Stack.Title>
          {props.titleDetail}
          {!first && (props.back || props.hideBackButton || !!leading?.length) && (
            <Stack.Screen.BackButton
              hidden={!!props.hideBackButton}
              displayMode={props.backButtonDisplayMode}
            />
          )}
          {!!leading?.length && (
            <Stack.Toolbar placement="left">
              {leading.map((item) => nativeItem(props, item))}
            </Stack.Toolbar>
          )}
          {pinned && <Portrait action={pinned} pinned />}
          {!!trailing?.length && (
            <Stack.Toolbar placement="right">
              {trailing.map((item) => nativeItem(props, item))}
            </Stack.Toolbar>
          )}
        </>
      )
    },
    Toolbar(props) {
      const { groups } = props
      return (
        <Stack.Toolbar placement="bottom">
          {groups.flatMap((group, index) => [
            index > 0 && (
              <Stack.Toolbar.Spacer
                key={'space-' + group[0].id}
                sharesBackground={false}
              />
            ),
            ...group.map((item) => nativeItem(props, item)),
          ])}
        </Stack.Toolbar>
      )
    },
    Search({
      routeFocused,
      searchFont,
      value,
      label,
      placeholder,
      autoFocus,
      placement,
      hideWhenScrolling,
      obscureBackground,
      dismissOnChange,
      onChangeText,
      onFocusChange,
      onSubmit,
    }) {
      const activeRoute = useRef(routeFocused)
      const commands = useRef<SearchBarCommands | null>(null)
      const previousScope = useRef(dismissOnChange)
      useLayoutEffect(() => {
        if (previousScope.current !== dismissOnChange) commands.current?.blur()
        previousScope.current = dismissOnChange
      }, [dismissOnChange])
      const latestValue = useRef(value)
      const text = useRef<string | undefined>(undefined)
      const needsFocus = useRef(autoFocus)
      const callbackFrame = useRef<number | undefined>(undefined)
      const nativeRef = useMemo(
        () => ({
          get current() {
            return commands.current
          },
          set current(instance: SearchBarCommands | null) {
            commands.current = instance
            if (callbackFrame.current !== undefined)
              cancelAnimationFrame(callbackFrame.current)
            if (!instance) return
            if (text.current !== latestValue.current) {
              instance.setText(latestValue.current)
              text.current = latestValue.current
            }
            if (needsFocus.current && activeRoute.current)
              callbackFrame.current = requestAnimationFrame(() => {
                needsFocus.current = false
                instance.focus()
              })
          },
        }),
        []
      )
      useLayoutEffect(() => {
        latestValue.current = value
        if (commands.current && text.current !== value) {
          commands.current.setText(value)
          text.current = value
        }
      }, [value])
      const change: NonNullable<SearchBarProps['onChangeText']> = useCallback(
        (event) => {
          if (!activeRoute.current) return
          text.current = event.nativeEvent.text
          onChangeText(text.current)
        },
        [onChangeText]
      )
      const submit: NonNullable<SearchBarProps['onSearchButtonPress']> = useCallback(
        (event) => {
          commands.current?.blur()
          onSubmit?.(event.nativeEvent.text)
        },
        [onSubmit]
      )
      // UIKit can replace or empty the hosted field during an interactive pop.
      // Rehydrate once on return without disturbing selection during normal typing.
      useLayoutEffect(() => {
        const wasFocused = activeRoute.current
        activeRoute.current = routeFocused
        if (routeFocused) {
          commands.current?.setText(latestValue.current)
          text.current = commands.current ? latestValue.current : undefined
        } else if (wasFocused) {
          if (callbackFrame.current !== undefined)
            cancelAnimationFrame(callbackFrame.current)
          needsFocus.current = false
          // An active controller can restore its keyboard for a different route's menu.
          commands.current?.cancelSearch()
        }
        return () => {
          text.current = undefined
        }
      }, [routeFocused])
      const focus = useCallback(() => {
        if (latestValue.current) commands.current?.setText(latestValue.current)
        onFocusChange?.(true)
      }, [onFocusChange])
      const blur = useCallback(() => onFocusChange?.(false), [onFocusChange])
      return (
        <>
          {searchFont}
          <Stack.SearchBar
            ref={nativeRef}
            placement={placement}
            hideWhenScrolling={hideWhenScrolling}
            allowToolbarIntegration={placement === 'stacked' ? false : undefined}
            obscureBackground={obscureBackground}
            placeholder={placeholder ?? label}
            onFocus={focus}
            onBlur={blur}
            onChangeText={change}
            onSearchButtonPress={submit}
          />
        </>
      )
    },
  }
}
