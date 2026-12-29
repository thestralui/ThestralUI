import { useContext } from 'react'
import {
  NativeScrollRegistration,
  ExpandedSplit,
  NavigationDirection,
  NavigationScreens,
  wideNavigationWidth,
} from '../navigation-stack/navigation-layout'
import {
  I18nManager,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from '../navigation-stack/navigation-primitives'
import { SafeAreaProvider } from '../navigation-stack/navigation-safe-area'
import { navigationPlatform } from '../navigation-stack/native-navigation-host'
import { getTabHosts, SystemSplitContent } from '../navigation-tabs/tab-hosts.native'
import type { NavigationSplitViewProps } from './navigation-split-view.types'
export function NavigationSplitView({
  sidebar,
  children,
  minimumWidth = wideNavigationWidth,
  nativeSplitEnabled = true,
  direction,
}: NavigationSplitViewProps) {
  const { width } = useWindowDimensions()
  const platform = navigationPlatform('NavigationSplitView')
  const screens = useContext(NavigationScreens)
  if (!platform) return null
  const native = getTabHosts(screens)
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

const styles = StyleSheet.create({
  detail: { flex: 1, minWidth: 0 },
})
