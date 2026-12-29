import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { controlHost } from '../../../styling/ports/native-controls'
import {
  createContext,
  isValidElement,
  useContext,
  useMemo,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import { MaterialIconButton, MaterialTabs } from './material-navigation'
import { SystemAccessoryButton } from '../navigation-stack/navigation-typography'
import { ScrollFocusRegion } from '../navigation-stack/scroll-focus-region'
import {
  ExpandedSplit,
  NativeScrollRegistration,
} from '../navigation-stack/navigation-layout'
import { Platform, StyleSheet, View } from '../navigation-stack/navigation-primitives'
import {
  SafeAreaProvider,
  SafeAreaView,
  SafeAreaInsetsContext,
} from '../navigation-stack/navigation-safe-area'
import { SystemScrollContent } from './tab-hosts.native'
import type { NavigationTabsProps } from './navigation-tab-types'
export type { NavigationTab, NavigationTabsProps } from './navigation-tab-types'
export type { TabRouter } from './navigation-tab-types'
export { NavigationScreenProvider } from '../navigation-stack/navigation-layout'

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
  symbol: string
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
  router,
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
    return router.material({
      items,
      hidden: hidden || expanded,
      renderBar: (selection) => (
        <MaterialTabs
          {...selection}
          items={items}
          accessory={accessory}
          iconOnly={iconOnly}
        />
      ),
    })
  }
  // UIKit gives a plain button its intrinsic shape, tint and hit target.
  const systemButton =
    isValidElement(accessory) && accessory.type === NavigationAccessoryButton
  const visibleAccessory = liquidGlassActive && !hidden && !expanded && accessory
  return (
    <>
      {router.system({
        items,
        hidden: hidden || expanded,
        expanded,
        tablet: Platform.isPad,
        liquidGlassActive,
        direction,
        minimizeBehavior,
        selectedTintColor,
        iconOnly,
        accessory: !systemButton && visibleAccessory,
      })}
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

export type { NavigationSplitViewProps } from '../navigation-split-view/navigation-split-view.types'
export { NavigationSplitView } from '../navigation-split-view/navigation-split-view.parts.native'
export { NavigationSidebar } from '../navigation-sidebar/navigation-sidebar.parts.native'

const styles = StyleSheet.create({
  detail: { flex: 1, minWidth: 0 },
})
