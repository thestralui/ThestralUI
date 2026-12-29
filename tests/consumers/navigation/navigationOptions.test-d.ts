import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs'
import type { Theme } from '@react-navigation/native'
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import {
  getNativeStackScreenOptions,
  getTabScreenOptions,
} from '@thestralui/private-ui/react-navigation'
import type {
  ExpoStackHosts as RawStack,
  createStackAdapter,
} from '@thestralui/private-ui/expo-stack'
import type {
  ExpoTabHosts as RawTabs,
  createTabRouter,
} from '@thestralui/private-ui/expo-tabs'
import type { useNativeNavigationTheme } from '@thestralui/private-ui/navigation-theme'
import type { NavigationStackHosts } from '@thestralui/private-ui/navigation-stack'
import type { TabRouter } from '@thestralui/private-ui/navigation-tabs'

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
type AssertExpoTabs<T extends RawTabs> = T

export type ExpoStackContract = AssertExpoStack<typeof import('expo-router').Stack>
type AssertExpoStack<T extends RawStack['Stack']> = T

export type ScreenContract = AssertScreenHosts<
  typeof import('@thestralui/react-native-screens/navigation').screenHosts
>
type AssertScreenHosts<
  T extends React.ComponentProps<
    typeof import('@thestralui/private-ui/navigation-tabs').NavigationScreenProvider
  >['value'],
> = T

type Accept<T extends true> = T
type Reject<T extends false> = T
type ExpoProvider = {
  Stack: typeof import('expo-router').Stack
  ThemeProvider: typeof import('expo-router/react-navigation').ThemeProvider
  useIsFocused: typeof import('expo-router/react-navigation').useIsFocused
  useIsFirstRoute(): boolean
}
export type StackProviderContract = Accept<ExpoProvider extends RawStack ? true : false>
export type TabsRouterContract = Accept<ExpoTabContract extends RawTabs ? true : false>
export type RequiresTheme = Reject<
  Omit<ExpoProvider, 'ThemeProvider'> extends RawStack ? true : false
>
export type RequiresTabs = Reject<
  Omit<ExpoTabContract, 'Tabs'> extends RawTabs ? true : false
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

export type StackBinding = Accept<
  ReturnType<typeof createStackAdapter> extends NavigationStackHosts ? true : false
>
export type TabBinding = Accept<
  ReturnType<typeof createTabRouter> extends TabRouter ? true : false
>
export type RequiresStackAdapter = Reject<
  ExpoProvider extends NavigationStackHosts ? true : false
>
export type RequiresTabAdapter = Reject<ExpoTabContract extends TabRouter ? true : false>
