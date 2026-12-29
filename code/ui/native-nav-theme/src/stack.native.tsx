import {
  MaterialHeader,
  MaterialToolbar,
  MaterialSearchField,
} from './materialNavigation'
import { getNativeCapabilities, resolveControl } from '@thestralui/web'
import {
  NavigationSearchFont,
  NavigationItemTitle,
  NavigationPortrait,
  systemActionToolbar,
} from './navigationTypography'
import { createNavigationScrollHook } from './navigationScroll'
import { useStackHosts, type NavigationStackHosts } from './stackHosts'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { Platform } from './navigationPrimitives'
import type { SearchBarCommands, SearchBarProps } from 'react-native-screens'
import type {
  NavigationBarProps,
  NavigationItem,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from './stackTypes'

export { NavigationHeaderCircle } from './NavigationHeaderCircle.native'
export { NavigationStack, type NavigationStackProps } from './NavigationStack'
export { NavigationStackProvider, type NavigationStackHosts } from './stackHosts'
export type * from './stackTypes'
export { NavigationScrollGroup, NavigationScrollGroups } from './navigationScrollGroups'

export const usesSystemNavigationBar = Platform.OS !== 'web'
export const useNavigationScrollToTop = createNavigationScrollHook(Platform.OS === 'ios')

// Header placement inspects the direct child types to create UIBarButtonItems.
function nativeItem(Stack: NavigationStackHosts['Stack'], item: NavigationItem) {
  const { liquidGlassActive } = getNativeCapabilities()
  if ('portrait' in item && item.portrait && Stack.Toolbar.View) {
    return (
      <Stack.Toolbar.View key={item.id} hidesSharedBackground={liquidGlassActive}>
        <NavigationPortrait action={item} />
      </Stack.Toolbar.View>
    )
  }
  if ('control' in item) {
    const Host = Stack.Toolbar.View
    if (!Host) throw new Error('A custom navigation control requires Stack.Toolbar.View.')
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
        icon={item.systemImage}
      >
        {item.actions.map((action) => (
          <Stack.Toolbar.MenuAction
            key={action.id}
            icon={action.systemImage}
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
      icon={item.value !== undefined ? undefined : item.systemImage}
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

function SystemNavigationBar(props: NavigationBarProps) {
  const { Stack, useIsFirstRoute, useIsFocused } = useStackHosts()
  const first = useIsFirstRoute()
  const focused = useIsFocused()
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
  const titleColor = !props.title && routeTitle ? 'transparent' : props.foregroundColor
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
      {(props.subtitle || props.titleMenu || props.titleAlignment) && (
        <NavigationItemTitle
          subtitle={props.subtitle}
          menu={props.titleMenu}
          alignment={props.titleAlignment}
        />
      )}
      {!first && (props.back || props.hideBackButton || !!leading?.length) && (
        <Stack.Screen.BackButton
          hidden={!!props.hideBackButton}
          displayMode={props.backButtonDisplayMode}
        />
      )}
      {!!leading?.length && (
        <Stack.Toolbar placement="left">
          {leading.map((item) => nativeItem(Stack, item))}
        </Stack.Toolbar>
      )}
      {pinned && <NavigationPortrait action={pinned} pinned />}
      {!!trailing?.length && (
        <Stack.Toolbar placement="right">
          {trailing.map((item) => nativeItem(Stack, item))}
        </Stack.Toolbar>
      )}
    </>
  )
}

export function NavigationBar(props: NavigationBarProps) {
  if (
    resolveControl(
      props.largeTitle || props.titlePlacement === 'content'
        ? 'NavigationLargeTitle'
        : 'NavigationBar'
    ).kind !== 'native'
  )
    return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialHeader {...props} />
  ) : (
    <SystemNavigationBar {...props} />
  )
}

function SystemNavigationToolbar(props: NavigationToolbarProps) {
  const { Stack } = useStackHosts()
  const groups = props.groups.filter((group) => group.length)
  const toolbar = systemActionToolbar({ ...props, groups })
  if (toolbar) return toolbar
  return (
    <Stack.Toolbar placement="bottom">
      {groups.flatMap((group, index) => [
        index > 0 && (
          <Stack.Toolbar.Spacer key={'space-' + group[0].id} sharesBackground={false} />
        ),
        ...group.map((item) => nativeItem(Stack, item)),
      ])}
    </Stack.Toolbar>
  )
}

export function NavigationToolbar(props: NavigationToolbarProps) {
  if (props.hidden || resolveControl('NavigationToolbar').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialToolbar {...props} />
  ) : (
    <SystemNavigationToolbar {...props} />
  )
}

function SystemSearchField({
  value,
  label,
  placeholder,
  autoFocus,
  autoCorrect,
  spellCheck,
  placement,
  hideWhenScrolling,
  obscureBackground,
  submitKey,
  accessory,
  dismissOnChange,
  onChangeText,
  onFocusChange,
  onSubmit,
}: NavigationSearchFieldProps) {
  const { Stack, useIsFocused } = useStackHosts()
  const routeFocused = useIsFocused()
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
      if (callbackFrame.current !== undefined) cancelAnimationFrame(callbackFrame.current)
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
      {(accessory || submitKey || autoCorrect != null || spellCheck != null) && (
        <NavigationSearchFont
          accessory={accessory}
          submitKey={submitKey}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
        />
      )}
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
}

export function NavigationSearchField(props: NavigationSearchFieldProps) {
  if (resolveControl('NavigationSearchField').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialSearchField {...props} />
  ) : (
    <SystemSearchField {...props} />
  )
}

export {
  SectionScrollView,
  CollapsingMediaScrollView,
  type CollapsingMediaScrollViewProps,
  MediaMosaic,
  DisclosureRows,
  type SectionScrollViewProps,
} from './SectionScrollView'
