import { getNativeCapabilities, resolveControl } from '@thestralui/web'
import { controlHost } from '@thestralui/native'
import {
  createContext,
  isValidElement,
  useContext,
  useMemo,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import type { SFSymbol } from 'sf-symbols-typescript'
import { MaterialIconButton, MaterialTabs } from './materialNavigation'
import { navigationHost } from './nativeNavigationHost'
import { SystemAccessoryButton } from './navigationTypography'
import { ScrollFocusRegion } from './scrollFocusRegion'
import {
  ExpandedSplit,
  NavigationDirection,
  wideNavigationWidth,
} from './navigationLayout'
import {
  I18nManager,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from './navigationPrimitives'
import {
  SafeAreaProvider,
  SafeAreaView,
  SafeAreaInsetsContext,
} from './navigationSafeArea'
import { useNativeNavigationTheme } from './index'
import { getTabHosts, SystemScrollContent, SystemSplitContent } from './tabHosts'
import type {
  NavigationTabsProps,
  NavigationSplitViewProps,
  NavigationSidebarProps,
} from './navigationTabTypes'
export type {
  NavigationTab,
  NavigationTabsProps,
  NavigationSplitViewProps,
} from './navigationTabTypes'
export type { TabRouter } from './tabRouter'

const NativeScrollRegistration = createContext(false)
export const NavigationScrollBottomInset = createContext(0)
export function useNavigationWideLayout() {
  return useContext(ExpandedSplit)
}

// The platform owns the rail and the status bar behind it.
export function useNavigationStatusBarBackground(_color?: string) {}

export function NavigationAccessoryButton({
  symbol,
  label,
  onPress,
}: {
  symbol: SFSymbol
  label: string
  icon: ReactNode
  onPress: () => void
}) {
  if (resolveControl('NavigationAccessoryButton').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialIconButton
      kind="accessory"
      diameter={56}
      action={{ id: 'accessory', systemImage: symbol, label, onPress }}
    />
  ) : (
    <SystemAccessoryButton symbol={symbol} label={label} onPress={onPress} />
  )
}

export function NavigationTabs({
  router: { Tabs, NativeTabs },
  items,
  direction,
  accessory,
  hidden = false,
  selectedTintColor,
  iconOnly,
  minimizeBehavior,
}: NavigationTabsProps) {
  const expanded = useContext(ExpandedSplit)
  if (resolveControl('NavigationTabs').kind !== 'native') return null
  const { platform, liquidGlassActive } = getNativeCapabilities()
  if (platform === 'android') {
    // React Navigation owns the routes only. Always supply a Material bar renderer,
    // including while hidden, so it cannot instantiate its JS tab bar.
    return (
      <Tabs
        activityEnabled
        tabBar={
          hidden || expanded
            ? () => null
            : (props) => (
                <MaterialTabs
                  {...props}
                  items={items}
                  accessory={accessory}
                  iconOnly={iconOnly}
                />
              )
        }
        screenOptions={{ headerShown: false, animation: 'none' }}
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
            }}
          />
        ))}
      </Tabs>
    )
  }
  // A classic UITabBar has no bottom accessory slot. UIKit omits this content
  // in compatibility mode. Leave the tab items and their hit areas untouched.
  const BottomAccessory = liquidGlassActive && NativeTabs.BottomAccessory
  // A bare UIButton gives UITabAccessory its intrinsic shape, tint and hit target.
  // Custom accessory contents continue to use the Expo native content host.
  const systemButton =
    isValidElement(accessory) && accessory.type === NavigationAccessoryButton
  const visibleAccessory = liquidGlassActive && !hidden && !expanded && accessory
  return (
    <>
      <NativeTabs
        hidden={hidden || expanded}
        activityEnabled
        sidebarAdaptable={Platform.isPad ? !expanded : undefined}
        minimizeBehavior={liquidGlassActive ? minimizeBehavior : undefined}
        tintColor={selectedTintColor}
        unstable_nativeProps={{ direction }}
      >
        {visibleAccessory && !systemButton && BottomAccessory && (
          <BottomAccessory>{accessory}</BottomAccessory>
        )}
        {items.map((item) => (
          <NativeTabs.Trigger
            key={item.name}
            name={item.name}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            unstable_nativeProps={{
              ios: {
                // Expo otherwise supplies a transparent scroll-edge appearance even
                // for an unstyled route. Let UIKit choose the edge and the shadow.
                ...(selectedTintColor == null && {
                  standardAppearance: undefined,
                  scrollEdgeAppearance: undefined,
                }),
                ...(liquidGlassActive &&
                  item.role && {
                    role: item.role,
                    systemItem: item.role,
                    automaticallyActivatesSearch: true,
                  }),
              },
            }}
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
      {systemButton && visibleAccessory}
    </>
  )
}

// A pane below a header measures zero at the top. A window-level Material
// sheet opened inside it still needs the status bar inset when fully expanded.
// Only pass that information through context. The pane applies no top padding.
function AndroidPaneInsets({ top, children }: PropsWithChildren<{ top?: number }>) {
  const pane = useContext(SafeAreaInsetsContext)
  const value = useMemo(
    () => (pane && pane.top === 0 && top ? { ...pane, top } : pane),
    [pane, top]
  )
  return (
    <SafeAreaInsetsContext.Provider value={value}>
      {children}
    </SafeAreaInsetsContext.Provider>
  )
}

/** Wrap one primary scroll view directly to register it with the owning native screen. */
export function NavigationScrollContent({
  children,
  avoidTabAccessory,
  embedded,
  obscured,
}: {
  children: React.ReactElement
  avoidTabAccessory?: boolean
  /** A toolbar or pane whose parent already accounts for system and accessory insets. */
  embedded?: 'intrinsic' | 'fill'
  /** Exclude a covered Android pane from reader, keyboard and pointer input. */
  obscured?: boolean
}) {
  const registered = useContext(NativeScrollRegistration)
  const windowTop = useContext(SafeAreaInsetsContext)?.top
  const minimumBottomInset = useContext(NavigationScrollBottomInset)
  const isolation = obscured
    ? ({
        importantForAccessibility: 'no-hide-descendants',
        pointerEvents: 'none',
      } as const)
    : undefined
  if (embedded) {
    // Track nested Android reader targets without giving a secondary scroller
    // ownership of the screen's primary scroll registration or safe area.
    return getNativeCapabilities().platform === 'android' ? (
      <ScrollFocusRegion
        {...isolation}
        style={embedded === 'fill' ? styles.detail : undefined}
      >
        {children}
      </ScrollFocusRegion>
    ) : (
      children
    )
  }
  if (getNativeCapabilities().platform === 'android') {
    if (!controlHost('ScrollFocusRegion')) return null
    // Android reveals a descendant against the scroll viewport, ignoring any
    // content padding after the last row. Measure the exposed pane itself,
    // after the tab bar or a floating accessory has claimed its space.
    return (
      <SafeAreaProvider
        style={{ flex: 1, marginBottom: Math.max(0, minimumBottomInset) }}
      >
        <SafeAreaView style={styles.detail} edges={['left', 'right', 'bottom']}>
          <AndroidPaneInsets top={windowTop}>
            <ScrollFocusRegion {...isolation} style={styles.detail}>
              {children}
            </ScrollFocusRegion>
          </AndroidPaneInsets>
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }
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

export function NavigationSplitView({
  sidebar,
  children,
  minimumWidth = wideNavigationWidth,
  nativeSplitEnabled = true,
  direction,
}: NavigationSplitViewProps) {
  const { width } = useWindowDimensions()
  const { platform } = getNativeCapabilities()
  if (resolveControl('NavigationSplitView').kind !== 'native') return null
  const native = getTabHosts()
  const split =
    platform === 'ios' && Platform.isPad && nativeSplitEnabled && native?.split
  const expanded = width >= minimumWidth && (platform === 'android' || !!split)
  const detail = (
    <ExpandedSplit.Provider value={expanded}>
      <NativeScrollRegistration.Provider value={!!split}>
        <NavigationDirection.Provider value={direction}>
          {children}
        </NavigationDirection.Provider>
      </NativeScrollRegistration.Provider>
    </ExpandedSplit.Provider>
  )
  if (split) {
    const Split = split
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
  if (platform === 'ios') return detail
  return (
    <View style={{ flex: 1, flexDirection: 'row', direction }}>
      {expanded && sidebar}
      <View style={[styles.detail, { overflow: 'hidden' }]} collapsable={false}>
        {detail}
      </View>
    </View>
  )
}

const Sidebar = navigationHost<{
  testID?: string
  style: { width: number } | { flex: number }
  configuration: object
  onAction: (event: { nativeEvent: { id: string } }) => void
}>('NavigationSidebar', Platform.OS === 'android' ? 'android' : 'ios')

export function NavigationSidebar({
  items,
  selected,
  onSelect,
  title,
  testID,
}: NavigationSidebarProps) {
  const { theme } = useNativeNavigationTheme()
  const android = getNativeCapabilities().platform === 'android'
  if (!Sidebar) return null
  return (
    <Sidebar
      testID={testID}
      style={android ? { width: 80 } : { flex: 1 }}
      configuration={{
        kind: 'rail',
        dark: theme.dark,
        title: title ?? '',
        items: items.map((item) => ({
          id: item.name,
          testID: item.testID,
          label: item.label,
          accessibilityLabel: item.accessibilityLabel,
          selected: item.name === selected,
          systemImage:
            item.name === selected ? (item.selectedSymbol ?? item.symbol) : item.symbol,
          badge: item.badge == null ? undefined : String(item.badge),
        })),
      }}
      onAction={({ nativeEvent: { id } }) => onSelect(id)}
    />
  )
}

const styles = StyleSheet.create({ detail: { flex: 1, minWidth: 0 } })
