import { navRadius, navSpace } from './navigationMetrics'
import { normalizeColor } from '@thestralui/web'
import { useTypography } from '@thestralui/web/typography'
import { SystemAccessoryButton, useNavigationFont } from './navigationTypography'
import {
  createContext,
  useContext,
  useEffect,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import { navigationLabelColor } from './navigationLabelColor'
import { NavigationDirection, wideNavigationWidth } from './navigationLayout'
import { secondaryNavigationInk } from './navigationColors'
import {
  I18nManager,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from './navigationPrimitives'
import {
  SafeAreaProvider,
  SafeAreaView,
  SafeAreaInsetsContext,
} from './navigationSafeArea'
import type { SFSymbol } from 'sf-symbols-typescript'
import type { NavigationIconRenderer, TabRouter } from './tabRouter'
export type { TabRouter } from './tabRouter'

import { useNativeNavigationTheme } from './index'
import { listenForSearchShortcut } from './searchShortcut'
import { NavigationButton, isTabPress } from './NavigationButton'
import { getTabHosts, SystemScrollContent, SystemSplitContent } from './tabHosts'

type Direction = 'rtl' | 'ltr'
const ExpandedSplit = createContext(false)
const TopNavigation = createContext(false)
const NativeScrollRegistration = createContext(false)
/** Distance from the lower scroll viewport edge to the top of an overlaid control. */
export const NavigationScrollBottomInset = createContext(0)

/** True when the enclosing split navigator is presenting its sidebar. */
export function useNavigationWideLayout() {
  return useContext(ExpandedSplit)
}

export interface NavigationTab {
  /** Name of the child route in the Expo Router layout. */
  name: string
  label: string
  accessibilityLabel?: string
  testID?: string
  symbol?: SFSymbol
  selectedSymbol?: SFSymbol
  role?: 'search'
  badge?: number | string
  /** Browser URL for the corresponding route in the expanded sidebar. */
  href?: string
  renderIcon?: NavigationIconRenderer
}

export interface NavigationTabsProps {
  router: TabRouter
  items: readonly NavigationTab[]
  direction?: Direction
  /** A companion action in the system tab accessory; drawn navigators reserve its own cell in the bar. */
  accessory?: ReactNode
  hidden?: boolean
  /** Hide visible titles while preserving the name and position of every system tab. */
  iconOnly?: boolean
  selectedTintColor?: string
  /** Center compact browser tabs in a capsule, preserving expanded navigation. */
  compactWebCapsule?: boolean
  minimizeBehavior?: 'automatic' | 'onScrollDown' | 'onScrollUp' | 'never'
}

export function NavigationAccessoryButton({
  symbol,
  label,
  icon,
  onPress,
}: {
  symbol: SFSymbol
  label: string
  icon: ReactNode
  onPress: () => void
}) {
  if (getTabHosts())
    return <SystemAccessoryButton symbol={symbol} label={label} onPress={onPress} />
  return (
    <NavigationButton
      prominent
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
    >
      {icon}
    </NavigationButton>
  )
}

/** Mount in a route layout, with one child route (or stack) per item. */
export function NavigationTabs({
  router: { Tabs, NativeTabs },
  items,
  direction,
  accessory,
  hidden = false,
  selectedTintColor,
  compactWebCapsule,
  iconOnly,
  minimizeBehavior = 'onScrollDown',
}: NavigationTabsProps) {
  const { theme, tabScreenOptions, surfaces } = useNativeNavigationTheme()
  const systemTabs = getTabHosts()
  const compactBar = systemTabs || Platform.OS === 'android' || Platform.OS === 'web'
  const caption = useTypography('caption', compactBar ? 'compactTab' : undefined)
  const tabLabel = useNavigationFont(caption)
  const insets = useContext(SafeAreaInsetsContext)
  const { width, fontScale } = useWindowDimensions()
  const android = Platform.OS === 'android'
  const expanded = useContext(ExpandedSplit)
  if (systemTabs) {
    return (
      <NativeTabs
        hidden={hidden || expanded}
        activityEnabled
        sidebarAdaptable={false}
        minimizeBehavior={minimizeBehavior}
        labelStyle={tabLabel}
        tintColor={selectedTintColor ?? theme.colors.primary}
        unstable_nativeProps={{ direction, colorScheme: theme.dark ? 'dark' : 'light' }}
      >
        {!!accessory && !hidden && !expanded && NativeTabs.BottomAccessory && (
          <NativeTabs.BottomAccessory>{accessory}</NativeTabs.BottomAccessory>
        )}
        {items.map((item) => (
          <NativeTabs.Trigger
            key={item.name}
            name={item.name}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            unstable_nativeProps={
              item.role
                ? {
                    ios: {
                      role: item.role,
                      systemItem: item.role,
                      automaticallyActivatesSearch: true,
                    },
                  }
                : undefined
            }
            testID={item.testID}
          >
            <NativeTabs.Trigger.Label hidden={iconOnly}>
              {item.label}
            </NativeTabs.Trigger.Label>
            {!!item.symbol && (
              <NativeTabs.Trigger.Icon
                sf={
                  item.selectedSymbol
                    ? { default: item.symbol, selected: item.selectedSymbol }
                    : item.symbol
                }
              />
            )}
            {item.badge != null && (
              <NativeTabs.Trigger.Badge>{String(item.badge)}</NativeTabs.Trigger.Badge>
            )}
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    )
  }
  const capsule =
    compactWebCapsule && Platform.OS === 'web' && width < wideNavigationWidth && !expanded
  const capsuleWidth = Math.min(
    width - 24,
    items.length * Math.max(78, caption.size * 6.5) + 4
  )
  const scrollable =
    capsule && capsuleWidth < items.length * Math.max(56, caption.size * 5)
  const navigator = (
    <Tabs
      activityEnabled
      tabBar={hidden || expanded ? () => null : undefined}
      screenOptions={{
        ...tabScreenOptions,
        headerShown: false,
        animation: 'none',
        tabBarAllowFontScaling: true,
        tabBarActiveTintColor: selectedTintColor ?? theme.colors.text,
        tabBarInactiveTintColor: secondaryNavigationInk(theme.colors),
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: caption.style,
        ...(scrollable && {
          tabBarItemStyle: { minWidth: Math.max(68, caption.size * 7) },
        }),
        tabBarBadgeStyle: caption.style,
        tabBarLabel: ({ color, children }) => (
          <Text
            {...caption.textProps}
            style={[
              caption.style,
              {
                color: navigationLabelColor(color, theme.colors.text),
                textAlign: 'center',
              },
              Platform.OS === 'web' && { maxWidth: '100%', alignSelf: 'stretch' },
            ]}
          >
            {children}
          </Text>
        ),
        tabBarStyle: [
          tabScreenOptions.tabBarStyle,
          {
            direction,
            height:
              (android ? 80 : 60) +
              Math.max(0, fontScale - 1) * caption.lineHeight +
              (insets?.bottom ?? 0),
            paddingTop: android ? navSpace.twoAndHalf : navSpace.one,
            ...(accessory &&
              !hidden &&
              !expanded &&
              (direction === 'rtl' ? { paddingLeft: 64 } : { paddingRight: 64 })),
            ...(Platform.OS === 'web' && { height: 'auto', minHeight: 60 }),
            ...(capsule &&
              ({
                width: capsuleWidth,
                ...(scrollable && { overflowX: 'auto' }),
                alignSelf: 'center',
                marginVertical: navSpace.two,
                paddingHorizontal: navSpace.one,
                paddingVertical: navSpace.one,
                borderRadius: 32,
                borderWidth: 1,
                borderColor: theme.colors.border,
                backgroundColor: normalizeColor(theme.colors.card, 0.88),
                backdropFilter: 'blur(18px) saturate(1.2)',
              } as const)),
          },
        ],
      }}
    >
      {items.map((item) => (
        <Tabs.Screen
          key={item.name}
          name={item.name}
          options={{
            title: item.label,
            tabBarAccessibilityLabel: item.accessibilityLabel ?? item.label,
            tabBarButtonTestID: item.testID,
            tabBarBadge: item.badge,
            tabBarButton: (button) => (
              <NavigationButton
                testID={button.testID}
                accessibilityRole={button.role === 'button' ? 'button' : 'tab'}
                accessibilityLabel={button['aria-label']}
                accessibilityState={{ selected: button['aria-selected'] }}
                // A route without a URL still dispatches its keyboard click from an anchor.
                href={button.href ?? (Platform.OS === 'web' ? '' : undefined)}
                selected={capsule && !!button['aria-selected']}
                revealInTabStrip={scrollable}
                style={[
                  button.style,
                  capsule && {
                    marginLeft: navSpace.pixel,
                    marginRight: navSpace.pixel,
                    paddingLeft: navSpace.half,
                    paddingRight: navSpace.half,
                    borderRadius: navRadius.capsule,
                    backgroundColor: button['aria-selected']
                      ? surfaces.selected
                      : 'transparent',
                  },
                ]}
                onPress={(event) => {
                  if (isTabPress(event)) button.onPress?.(event)
                }}
                onLongPress={button.onLongPress}
              >
                {button.children}
              </NavigationButton>
            ),
            tabBarIcon:
              item.renderIcon &&
              ((state) => (
                <View
                  style={[
                    styles.tabIndicator,
                    {
                      backgroundColor:
                        state.focused && !capsule ? surfaces.selected : 'transparent',
                    },
                  ]}
                >
                  {item.renderIcon?.(state)}
                </View>
              )),
          }}
        />
      ))}
    </Tabs>
  )
  if (!accessory || hidden || expanded) return navigator
  return (
    <View style={styles.detail}>
      {navigator}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          ...(direction === 'rtl' ? { left: navSpace.two } : { right: navSpace.two }),
          bottom: (android ? navSpace.four : navSpace.oneAndHalf) + (insets?.bottom ?? 0),
        }}
      >
        {accessory}
      </View>
    </View>
  )
}

/** Wrap one primary scroll view directly to register it with the owning native screen. */
export function NavigationScrollContent({
  children,
  avoidTabAccessory,
}: {
  children: React.ReactElement
  avoidTabAccessory?: boolean
}) {
  const registered = useContext(NativeScrollRegistration)
  const minimumBottomInset = useContext(NavigationScrollBottomInset)
  return registered ? (
    <SystemScrollContent
      avoidTabAccessory={avoidTabAccessory}
      minimumBottomInset={minimumBottomInset}
    >
      {children}
    </SystemScrollContent>
  ) : (
    children
  )
}

export interface NavigationSplitViewProps extends PropsWithChildren {
  sidebar: ReactNode
  minimumWidth?: number
  /** Enable after applying the Expo Router config plugin and rebuilding the iOS app. */
  nativeSplitEnabled?: boolean
  direction?: Direction
}

export function NavigationSplitView({
  sidebar,
  children,
  minimumWidth = wideNavigationWidth,
  nativeSplitEnabled = false,
  direction,
}: NavigationSplitViewProps) {
  const { width } = useWindowDimensions()
  const title = useTypography('title')
  const { theme } = useNativeNavigationTheme()
  const native = getTabHosts()
  const nativePad = native && Platform.OS === 'ios' && Platform.isPad
  const expanded = width >= minimumWidth && (!native || !!nativePad)
  const detail = (
    <ExpandedSplit.Provider value={expanded}>
      <NativeScrollRegistration.Provider value={nativeSplitEnabled && !!native}>
        <NavigationDirection.Provider value={direction}>
          {children}
        </NavigationDirection.Provider>
      </NativeScrollRegistration.Provider>
    </ExpandedSplit.Provider>
  )
  if (nativePad && nativeSplitEnabled) {
    const Split = native.split
    return (
      <Split.Host
        preferredDisplayMode={expanded ? 'oneBesideSecondary' : 'secondaryOnly'}
        preferredSplitBehavior="tile"
        primaryBackgroundStyle="sidebar"
        primaryEdge={
          direction && (direction === 'rtl') !== I18nManager.isRTL
            ? 'trailing'
            : 'leading'
        }
        topColumnForCollapsing="secondary"
        colorScheme={theme.dark ? 'dark' : 'light'}
      >
        <Split.Column>
          <SafeAreaProvider>{sidebar}</SafeAreaProvider>
        </Split.Column>
        <Split.Column>
          <SystemSplitContent>
            <SafeAreaProvider
              style={{ direction: direction ?? (I18nManager.isRTL ? 'rtl' : 'ltr') }}
            >
              {detail}
            </SafeAreaProvider>
          </SystemSplitContent>
        </Split.Column>
      </Split.Host>
    )
  }
  if (native && !nativePad) return detail
  const top = Platform.OS === 'web' && expanded && width < 1024
  return (
    <View style={[styles.columns, top && { flexDirection: 'column' }, { direction }]}>
      {expanded && (
        <View
          style={[
            top ? styles.top : styles.sidebar,
            Platform.OS === 'web'
              ? {
                  // Reserve enough inline space for an enlarged heading and its insets.
                  ...(!top &&
                    title.size * 5 + 56 > 232 && {
                      width: Math.min(width * 0.36, title.size * 5 + 56),
                      maxWidth: width * 0.36,
                    }),
                  borderTopWidth: 0,
                  borderBottomWidth: top ? 1 : 0,
                  borderLeftWidth: !top && direction === 'rtl' ? 1 : 0,
                  borderRightWidth: !top && direction !== 'rtl' ? 1 : 0,
                }
              : { borderEndWidth: 1 },
            {
              backgroundColor:
                Platform.OS === 'web'
                  ? `color-mix(in srgb, ${theme.colors.text} 5%, ${theme.colors.background})`
                  : theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <TopNavigation.Provider value={top}>{sidebar}</TopNavigation.Provider>
        </View>
      )}
      <View style={styles.detail}>{detail}</View>
    </View>
  )
}

interface NavigationSidebarProps {
  items: readonly NavigationTab[]
  selected?: string
  onSelect: (name: string) => void
  title?: string
  testID?: string
}

/** Sidebar content for NavigationSplitView. Row labels can wrap at accessibility sizes. */
export function NavigationSidebar({
  items,
  selected,
  onSelect,
  title,
  testID,
}: NavigationSidebarProps) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  const top = useContext(TopNavigation)
  const heading = useTypography('title')
  const label = useTypography('subheadline')
  const selectedLabel = useTypography('label')
  const { width } = useWindowDimensions()
  const wrapTop = top && width < selectedLabel.size * 32
  const badge = useTypography('caption')
  const searchRoute = items.find((item) => item.role === 'search')?.name
  useEffect(() => {
    if (Platform.OS !== 'web' || !searchRoute) return
    return listenForSearchShortcut(() => onSelect(searchRoute))
  }, [onSelect, searchRoute])
  return (
    <SafeAreaView style={top ? undefined : styles.detail}>
      <ScrollView
        horizontal={top && !wrapTop}
        {...(Platform.OS === 'web' && { accessibilityRole: 'navigation' as const })}
        accessibilityLabel={title}
        testID={testID}
        contentContainerStyle={[
          top ? styles.topContent : styles.sidebarContent,
          wrapTop && { flexWrap: 'wrap' },
        ]}
      >
        {title && (
          <Text
            {...heading.textProps}
            accessibilityRole="header"
            style={[
              top ? styles.topHeading : styles.heading,
              wrapTop && { flexBasis: '100%' },
              heading.style,
              { color: colors.text },
            ]}
          >
            {title}
          </Text>
        )}
        {items.map((item) => {
          const focused = item.name === selected
          const type = focused ? selectedLabel : label
          return (
            <NavigationButton
              key={item.name}
              accessibilityRole={Platform.OS === 'web' && item.href ? 'link' : 'tab'}
              href={item.href}
              selected={focused}
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              testID={item.testID}
              onPress={() => onSelect(item.name)}
              style={[styles.row, top && styles.topItem]}
            >
              {item.renderIcon?.({ focused, color: colors.text, size: 22 })}
              <Text
                {...type.textProps}
                style={[styles.label, type.style, { color: colors.text }]}
              >
                {item.label}
              </Text>
              {item.badge != null && (
                <Text
                  {...badge.textProps}
                  style={[
                    styles.badge,
                    badge.style,
                    { color: colors.card, backgroundColor: colors.text },
                  ]}
                >
                  {item.badge}
                </Text>
              )}
            </NavigationButton>
          )
        })}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  columns: { flex: 1, flexDirection: 'row' },
  detail: { flex: 1, minWidth: 0 },
  sidebar: {
    width: '22%',
    minWidth: 176,
    maxWidth: 232,
    borderStyle: 'solid',
  },
  top: { flexShrink: 0, borderStyle: 'solid' },
  topContent: {
    flexDirection: 'row',
    flexGrow: 1,
    alignItems: 'center',
    paddingLeft: navSpace.six,
    paddingRight: navSpace.six,
    paddingTop: navSpace.oneAndHalf,
    paddingBottom: navSpace.oneAndHalf,
    gap: navSpace.oneAndHalf,
  },
  topHeading: {
    flexGrow: 1,
    marginEnd: navSpace.five,
  },
  topItem: {
    minHeight: 40,
    borderRadius: navRadius.small,
    paddingVertical: navSpace.one,
    gap: navSpace.two,
  },
  sidebarContent: { padding: navSpace.four, gap: navSpace.oneAndHalf },
  heading: {
    marginLeft: navSpace.three,
    marginRight: navSpace.three,
    marginTop: navSpace.three,
    marginBottom: navSpace.sidebarHeadingAfter,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: navSpace.three,
    borderRadius: navRadius.row,
    paddingLeft: navSpace.three,
    paddingRight: navSpace.three,
    paddingTop: navSpace.two,
    paddingBottom: navSpace.two,
  },
  label: { flex: 1 },
  badge: {
    borderRadius: navRadius.badge,
    overflow: 'hidden',
    textAlign: 'center',
    minWidth: 20,
    paddingLeft: navSpace.badgeInset,
    paddingRight: navSpace.badgeInset,
  },
  tabIndicator: {
    width: 58,
    height: 32,
    borderRadius: navRadius.menu,
    justifyContent: 'center',
    alignItems: 'center',
  },
})
