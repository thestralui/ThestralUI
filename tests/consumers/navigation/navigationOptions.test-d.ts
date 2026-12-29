import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs'
import type { Theme } from '@react-navigation/native'
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import {
  getNativeStackScreenOptions,
  getTabScreenOptions,
} from '../../../apps/harness/src/adapters/reactNavigation'
import type { useNativeNavigationTheme } from '../../../apps/harness/visual/native/NavigationCases'

declare const current: ReturnType<typeof useNativeNavigationTheme>
const navigation = {
  ...current,
  nativeStackScreenOptions: getNativeStackScreenOptions(current.theme),
  tabScreenOptions: getTabScreenOptions(current.theme),
}
const theme: Theme = navigation.theme

navigation.nativeStackScreenOptions satisfies NativeStackNavigationOptions
navigation.tabScreenOptions satisfies BottomTabNavigationOptions
getNativeStackScreenOptions(theme) satisfies NativeStackNavigationOptions
getTabScreenOptions(theme) satisfies BottomTabNavigationOptions

// Expo Router's route declarations must satisfy the harness hosts directly.
export type ExpoTabContract = AssertExpoTabs<{
  Tabs: typeof import('expo-router/js-tabs').Tabs
  NativeTabs: typeof import('expo-router/native-tabs').NativeTabs
}>
type AssertExpoTabs<
  T extends import('../../../apps/harness/src/adapters/tabRouter').ExpoTabHosts,
> = T

export type ExpoStackContract = AssertExpoStack<typeof import('expo-router').Stack>
type AssertExpoStack<
  T extends
    import('../../../apps/harness/src/adapters/stackRouter').ExpoStackHosts['Stack'],
> = T

export type ScreenContract = AssertScreenHosts<
  typeof import('../../../packages/integrations/system-ui/react-native-screens/src/navigation.native').screenHosts
>
type AssertScreenHosts<
  T extends React.ComponentProps<
    typeof import('../../../apps/harness/visual/native/NavigationCases').NavigationScreenProvider
  >['value'],
> = T
