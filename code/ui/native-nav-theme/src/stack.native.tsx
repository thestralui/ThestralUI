import { useTypography } from '@thestralui/web/typography'
import {
  NavigationSearchFont,
  NavigationItemTitle,
  NavigationItemButton,
  NavigationPortrait,
  systemActionToolbar,
  useNavigationFont,
} from './navigationTypography'
import { createNavigationScrollHook } from './navigationScroll'
import { useStackHosts, type NavigationStackHosts } from './stackHosts'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { Platform } from 'react-native'
import { Text, View } from './navigationPrimitives'
import { secondaryNavigationInk } from './navigationColors'
import {
  featureFlags,
  type SearchBarCommands,
  type SearchBarProps,
} from 'react-native-screens'
import { useNativeNavigationTheme } from './index'
import {
  DrawnNavigationBar,
  DrawnNavigationToolbar,
  DrawnSearchField,
} from './stackFallback'
import type {
  NavigationBarProps,
  NavigationItem,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from './stackTypes'

export { NavigationHeaderCircle } from './NavigationHeaderCircle'
export { NavigationStack, type NavigationStackProps } from './NavigationStack'
export { NavigationStackProvider, type NavigationStackHosts } from './stackHosts'
export type * from './stackTypes'
export { NavigationScrollGroup, NavigationScrollGroups } from './navigationScrollGroups'

export const usesSystemNavigationBar =
  Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26

// Fabric can remount toolbar children while UIKit is enumerating them during layout.
// Let the screens host apply their measurements after that enumeration completes.
if (
  usesSystemNavigationBar &&
  featureFlags?.experiment &&
  'synchronousHeaderSubviewUpdatesEnabled' in featureFlags.experiment
) {
  featureFlags.experiment.synchronousHeaderSubviewUpdatesEnabled = false
}

export const useNavigationScrollToTop = createNavigationScrollHook(
  usesSystemNavigationBar
)

// Header placement inspects the direct child types to create UIBarButtonItems.
function nativeItem(
  Stack: NavigationStackHosts['Stack'],
  item: NavigationItem,
  font: ReturnType<typeof useNavigationFont>,
  valueFont: ReturnType<typeof useNavigationFont>,
  dark: boolean,
  foregroundColor?: string
) {
  if (
    (('content' in item && item.content) ||
      ('symbolGlass' in item && item.symbolGlass)) &&
    Stack.Toolbar.View
  ) {
    return (
      <Stack.Toolbar.View key={item.id} hidesSharedBackground>
        <NavigationItemButton
          action={item}
          dark={dark}
          foregroundColor={foregroundColor}
        />
      </Stack.Toolbar.View>
    )
  }
  if ('portrait' in item && item.portrait && Stack.Toolbar.View) {
    return (
      <Stack.Toolbar.View key={item.id} hidesSharedBackground>
        <NavigationPortrait action={item} />
      </Stack.Toolbar.View>
    )
  }
  if ('control' in item) {
    const Host = Stack.Toolbar.View
    if (!Host) throw new Error('A custom navigation control requires Stack.Toolbar.View.')
    return (
      <Host key={item.id} hidesSharedBackground>
        {item.control}
      </Host>
    )
  }
  if ('actions' in item)
    return (
      <Stack.Toolbar.Menu
        key={item.id}
        style={font}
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
      separateBackground={item.value !== undefined || undefined}
      hidesSharedBackground={item.hidesSharedBackground}
      disabled={item.disabled}
      style={item.value !== undefined && item.compactValue ? valueFont : font}
      selected={item.selected}
      onPress={item.onPress}
    >
      {item.value ?? item.label}
    </Stack.Toolbar.Button>
  )
}

function SystemNavigationBar(props: NavigationBarProps) {
  const { Stack, useIsFirstRoute } = useStackHosts()
  const first = useIsFirstRoute()
  const customBack = !!props.back?.systemImage
  const leading =
    (first || customBack) && props.back
      ? [
          { systemImage: 'chevron.backward' as const, ...props.back },
          ...(props.leading ?? []),
        ]
      : props.leading
  const { theme } = useNativeNavigationTheme()
  const title = useNavigationFont(
    useTypography(props.titleRole ?? 'title'),
    props.foregroundColor ?? theme.colors.text
  )
  const largeTitle = useNavigationFont(useTypography('display'), theme.colors.text)
  const action = useNavigationFont(useTypography('label'))
  const valueFont = useNavigationFont(useTypography('footnote'))
  const headerStyle = useMemo(
    () => ({
      color: props.foregroundColor ?? theme.colors.primary,
      ...(props.backgroundColor && {
        backgroundColor: props.backgroundColor,
        shadowColor: 'transparent' as const,
      }),
    }),
    [theme.colors.primary, props.foregroundColor, props.backgroundColor]
  )
  const last = props.trailing?.at(-1)
  const pinned = last && 'portrait' in last && last.portrait ? last : undefined
  const trailing = pinned ? props.trailing?.slice(0, -1) : props.trailing
  const routeTitle = props.historyTitle ?? props.title
  const contentTitle = props.titlePlacement === 'content' && !props.titleMenu
  const hideVisualTitle = contentTitle || (!props.title && !!routeTitle)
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
      <Stack.Title
        style={title}
        largeStyle={largeTitle}
        large={!contentTitle && (props.largeTitle ?? false)}
        asChild={hideVisualTitle || undefined}
      >
        {hideVisualTitle ? <View accessible={false} /> : props.title}
      </Stack.Title>
      {!contentTitle &&
        ((props.title && !props.largeTitle) ||
          props.subtitle ||
          props.titleMenu ||
          props.titleAlignment) && (
          <NavigationItemTitle
            inline={!props.largeTitle}
            subtitle={props.subtitle}
            menu={props.titleMenu}
            title={props.title}
            alignment={props.titleAlignment}
            titleRole={props.titleRole}
            foregroundColor={props.foregroundColor}
          />
        )}
      {!first && (props.back || props.hideBackButton || !!leading?.length) && (
        <Stack.Screen.BackButton
          hidden={customBack || !!props.hideBackButton}
          displayMode="minimal"
        />
      )}
      {!!leading?.length && (
        <Stack.Toolbar placement="left">
          {leading.map((item) =>
            nativeItem(Stack, item, action, valueFont, theme.dark, props.foregroundColor)
          )}
        </Stack.Toolbar>
      )}
      {pinned && <NavigationPortrait action={pinned} pinned />}
      {!!trailing?.length && (
        <Stack.Toolbar placement="right">
          {trailing.map((item) =>
            nativeItem(Stack, item, action, valueFont, theme.dark, props.foregroundColor)
          )}
        </Stack.Toolbar>
      )}
      {contentTitle && <PageTitle {...props} />}
    </>
  )
}

function PageTitle({
  title,
  titleRole,
  titleAlignment,
  subtitle,
  foregroundColor,
}: NavigationBarProps) {
  const { theme } = useNativeNavigationTheme()
  const heading = useTypography(titleRole ?? 'title')
  const caption = useTypography('caption')
  const textAlign = titleAlignment === 'center' ? 'center' : undefined
  return (
    <View>
      <Text
        {...heading.textProps}
        accessibilityRole="header"
        style={[
          heading.style,
          { textAlign, color: foregroundColor ?? theme.colors.text },
        ]}
      >
        {title}
      </Text>
      {!!subtitle && (
        <Text
          {...caption.textProps}
          style={[
            caption.style,
            { textAlign, color: secondaryNavigationInk(theme.colors) },
          ]}
        >
          {subtitle}
        </Text>
      )}
    </View>
  )
}

export function NavigationBar(props: NavigationBarProps) {
  return usesSystemNavigationBar ? (
    <SystemNavigationBar {...props} />
  ) : (
    <DrawnNavigationBar {...props} />
  )
}

function SystemNavigationToolbar(props: NavigationToolbarProps) {
  const { Stack } = useStackHosts()
  const { theme } = useNativeNavigationTheme()
  const label = useTypography('label')
  const action = useNavigationFont(label)
  const valueFont = useNavigationFont(useTypography('footnote'))
  const groups = props.groups.filter((group) => group.length)
  const toolbar = systemActionToolbar(props, label, theme.colors.primary)
  if (toolbar) return toolbar
  return (
    <Stack.Toolbar placement="bottom" tintColor={theme.colors.primary}>
      {groups.flatMap((group, index) => [
        index > 0 && (
          <Stack.Toolbar.Spacer key={'space-' + group[0].id} sharesBackground={false} />
        ),
        ...group.map((item) => nativeItem(Stack, item, action, valueFont, theme.dark)),
      ])}
    </Stack.Toolbar>
  )
}

export function NavigationToolbar(props: NavigationToolbarProps) {
  if (props.hidden) return null
  return usesSystemNavigationBar ? (
    <SystemNavigationToolbar {...props} />
  ) : (
    <DrawnNavigationToolbar {...props} />
  )
}

function SystemSearchField({
  value,
  label,
  placeholder,
  autoFocus,
  placement = 'integrated',
  submitKey,
  accessory,
  dismissOnChange,
  onChangeText,
  onFocusChange,
  onSubmit,
}: NavigationSearchFieldProps) {
  const { theme } = useNativeNavigationTheme()
  const body = useTypography('body')
  const { fontSize } = useNavigationFont(body)
  // UIKit's integrated editor stays 44 pt tall. Its stacked row grows with Dynamic Type.
  const lineHeight = (fontSize / body.size) * body.lineHeight
  const searchPlacement = lineHeight > 44 ? 'stacked' : placement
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
      <NavigationSearchFont
        typography={body}
        accessory={accessory}
        submitKey={submitKey}
        prompt={{ full: placeholder ?? label, compact: label }}
      />
      <Stack.SearchBar
        ref={nativeRef}
        placement={searchPlacement}
        hideWhenScrolling={false}
        allowToolbarIntegration={searchPlacement !== 'stacked'}
        obscureBackground={false}
        placeholder={placeholder ?? label}
        textColor={theme.colors.text}
        tintColor={theme.colors.primary}
        onFocus={focus}
        onBlur={blur}
        onChangeText={change}
        onSearchButtonPress={submit}
      />
    </>
  )
}

export function NavigationSearchField(props: NavigationSearchFieldProps) {
  return usesSystemNavigationBar ? (
    <SystemSearchField {...props} />
  ) : (
    <DrawnSearchField {...props} />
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
