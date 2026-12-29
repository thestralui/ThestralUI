import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs'
import type { Theme } from '@react-navigation/native'
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import {
  getNativeStackScreenOptions,
  getTabScreenOptions,
} from '../../../apps/harness/src/adapters/reactNavigation'
import type {
  StackBindings as StackHosts,
  TabBindings as TabHosts,
  useNativeNavigationTheme,
} from '../../../apps/harness/visual/native/NavigationCases'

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

// The private entry also accepts unadapted hosts from existing applications.
type RawStack = Extract<StackHosts, { Stack: unknown }>
type RawTabs = Extract<TabHosts, { NativeTabs: unknown }>
type Accept<T extends true> = T
type Reject<T extends false> = T
type ExpoProvider = {
  Stack: typeof import('expo-router').Stack
  ThemeProvider: typeof import('expo-router/react-navigation').ThemeProvider
  useIsFocused: typeof import('expo-router/react-navigation').useIsFocused
  useIsFirstRoute(): boolean
}
export type StackProviderContract = Accept<ExpoProvider extends StackHosts ? true : false>
export type TabsRouterContract = Accept<ExpoTabContract extends TabHosts ? true : false>
export type RequiresTheme = Reject<
  Omit<ExpoProvider, 'ThemeProvider'> extends StackHosts ? true : false
>
export type RequiresTabs = Reject<
  Omit<ExpoTabContract, 'Tabs'> extends TabHosts ? true : false
>
export type ButtonSymbol = Reject<
  React.FC<{ icon?: number }> extends RawStack['Stack']['Toolbar']['Button']
    ? true
    : false
>
export type TriggerSymbol = Reject<
  React.FC<{ sf: number }> extends RawTabs['NativeTabs']['Trigger']['Icon'] ? true : false
>
export type SelectedSymbol = Reject<
  React.FC<{
    sf: { default: string; selected: number }
  }> extends RawTabs['NativeTabs']['Trigger']['Icon']
    ? true
    : false
>
export type UnsupportedProps = Reject<
  React.FC<{
    icon?: string
    extra: number
  }> extends RawStack['Stack']['Toolbar']['Button']
    ? true
    : false
>
