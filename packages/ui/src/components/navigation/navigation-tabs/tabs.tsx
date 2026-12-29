import { navRadius, navSpace } from '../navigation-stack/navigation-stack.model'
import { normalizeColor } from '../../../../../core/src/style/to-css/normalizeColor'
import { useTypography } from '../../../styling/typography/typographyContext'
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import { ScrollFocusRegion } from '../navigation-stack/scroll-focus-region'
import { navigationLabelColor } from '../navigation-stack/navigation-label-color'
import { ExpandedSplit, wideNavigationWidth } from '../navigation-stack/navigation-layout'
import { secondaryNavigationInk } from '../navigation-stack/navigation-colors'
import {
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from '../navigation-stack/navigation-primitives'
import {
  SafeAreaProvider,
  SafeAreaView,
  SafeAreaInsetsContext,
} from '../navigation-stack/navigation-safe-area'
import type { TextLayoutEvent } from '../../../styling/ports/native-host'
import type { NavigationTabsProps } from './navigation-tab-types'
export type { NavigationTab, NavigationTabsProps } from './navigation-tab-types'
export type { TabRouter } from './navigation-tab-types'
export { NavigationScreenProvider } from '../navigation-stack/navigation-layout'

import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import { NavigationButton } from '../navigation-bar/navigation-button'

const tabIndicatorHeight = 32
const tabIndicatorWidth = 58
/** Distance from the lower scroll viewport edge to the top of an overlaid control. */
export const NavigationScrollBottomInset = createContext(0)

/** True when the enclosing split navigator is presenting its sidebar. */
export function useNavigationWideLayout() {
  return useContext(ExpandedSplit)
}

export function NavigationAccessoryButton({
  label,
  icon,
  onPress,
}: {
  symbol: string
  label: string
  icon: ReactNode
  onPress: () => void
}) {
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
  router,
  items,
  direction,
  accessory,
  hidden = false,
  selectedTintColor,
  compactWebCapsule,
}: NavigationTabsProps) {
  const { theme, surfaces } = useNativeNavigationTheme()
  const caption = useTypography('caption', 'compactTab')
  const insets = useContext(SafeAreaInsetsContext)
  const { width, fontScale } = useWindowDimensions()
  const android = Platform.OS === 'android'
  const expanded = useContext(ExpandedSplit)
  const [captions, setCaptions] = useState<
    ReadonlyMap<string, { extra: number; width: number }>
  >(() => new Map())
  // The router clips each destination to the tab bar. Measure extra lines in
  // native points so an enlarged caption keeps its full size and the system
  // navigation inset is still added exactly once.
  function measureCaption(label: string, { nativeEvent: { lines } }: TextLayoutEvent) {
    const extra = lines.length > 1 ? Math.ceil(lines[lines.length - 1].y - lines[0].y) : 0
    // Native line widths include the spaces at soft breaks. Keep the single
    // line requirement after reflow so the tab does not shrink and wrap again.
    const width = Math.ceil(lines.reduce((sum, line) => sum + line.width, 0))
    setCaptions((current) => {
      const previous = current.get(label)
      if (previous?.extra === extra && previous.width === width) return current
      const next = new Map(current)
      for (const key of current.keys()) {
        if (!items.some((item) => item.label === key)) next.delete(key)
      }
      next.set(label, { extra, width })
      return next
    })
  }
  const capsule =
    compactWebCapsule && Platform.OS === 'web' && width < wideNavigationWidth && !expanded
  const capsuleWidth = Math.min(
    width - 24,
    items.length * Math.max(78, caption.size * 6.5) + 4
  )
  const scrollable =
    capsule && capsuleWidth < items.length * Math.max(56, caption.size * 5)
  const extraHeight =
    android && captions.size
      ? Math.max(0, ...items.map(({ label }) => captions.get(label)?.extra ?? 0))
      : 0
  // Keep equal destinations unless a longer caption needs space that its
  // neighbours can spare. Allow for the router's padding and the focus rim.
  // A narrow bar or a hard line break still uses the measured height above.
  const barWidth =
    width - (insets?.left ?? 0) - (insets?.right ?? 0) - (accessory ? 64 : 0)
  const minimums =
    android && !hidden && !expanded
      ? items.map(
          ({ label }) =>
            Math.max(tabIndicatorWidth, captions.get(label)?.width ?? Infinity) +
            navSpace.four
        )
      : []
  const fitCaptions =
    minimums.some((size) => size > barWidth / items.length) &&
    minimums.reduce((sum, size) => sum + size, 0) <= barWidth
  const navigator = router.drawn({
    items,
    hidden: hidden || expanded,
    theme,
    activeColor: selectedTintColor ?? theme.colors.text,
    inactiveColor: secondaryNavigationInk(theme.colors),
    // The 28 dp icon slot otherwise covers the first Arabic marks.
    iconStyle: android ? styles.androidIconSlot : undefined,
    captionStyle: caption.style,
    minimumWidth: scrollable ? Math.max(68, caption.size * 7) : undefined,
    minimums: fitCaptions ? minimums : undefined,
    renderLabel: (children, color) => (
      <Text
        {...caption.textProps}
        {...(android && {
          textBreakStrategy: 'balanced' as const,
          onTextLayout: (event: TextLayoutEvent) => measureCaption(children, event),
        })}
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
    barStyle: {
      direction,
      height:
        (android ? 80 + extraHeight : 60) +
        Math.max(0, fontScale - 1) * caption.lineHeight +
        (insets?.bottom ?? 0),
      paddingTop: android ? navSpace.oneAndHalf : navSpace.one,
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
    renderButton: (button) => (
      <NavigationButton
        testID={button.testID}
        accessibilityRole={button.role === 'button' ? 'button' : 'tab'}
        accessibilityLabel={button.label}
        accessibilityState={{ selected: button.selected }}
        // A route without a URL still dispatches its keyboard click from an anchor.
        href={button.href ?? (Platform.OS === 'web' ? '' : undefined)}
        selected={capsule && !!button.selected}
        revealInTabStrip={scrollable}
        style={[
          button.style,
          capsule && {
            marginLeft: navSpace.pixel,
            marginRight: navSpace.pixel,
            paddingLeft: navSpace.half,
            paddingRight: navSpace.half,
            borderRadius: navRadius.capsule,
            backgroundColor: button.selected ? surfaces.selected : 'transparent',
          },
        ]}
        onPress={button.onPress}
        onReveal={button.reveal}
        onLongPress={button.onLongPress}
      >
        {button.children}
      </NavigationButton>
    ),
    renderIcon: (item, state) => (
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
    ),
  })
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
    return Platform.OS === 'android' ? (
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
  if (Platform.OS === 'android') {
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
  return children
}

export type { NavigationSplitViewProps } from '../navigation-split-view/navigation-split-view.types'
export {
  NavigationSplitView,
  useNavigationStatusBarBackground,
} from '../navigation-split-view/navigation-split-view.parts'
export { NavigationSidebar } from '../navigation-sidebar/navigation-sidebar.parts'

const styles = StyleSheet.create({
  detail: { flex: 1, minWidth: 0 },
  androidIconSlot: { height: tabIndicatorHeight, marginBottom: navSpace.one },
  tabIndicator: {
    width: tabIndicatorWidth,
    height: tabIndicatorHeight,
    borderRadius: navRadius.menu,
    justifyContent: 'center',
    alignItems: 'center',
  },
})
