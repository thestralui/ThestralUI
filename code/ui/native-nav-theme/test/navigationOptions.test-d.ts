import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs'
import type { Theme } from '@react-navigation/native'
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import {
  getNativeStackScreenOptions,
  getTabScreenOptions,
  type useNativeNavigationTheme,
} from '../src'

declare const navigation: ReturnType<typeof useNativeNavigationTheme>
const theme: Theme = navigation.theme

navigation.nativeStackScreenOptions satisfies NativeStackNavigationOptions
navigation.tabScreenOptions satisfies BottomTabNavigationOptions
getNativeStackScreenOptions(theme) satisfies NativeStackNavigationOptions
getTabScreenOptions(theme) satisfies BottomTabNavigationOptions

// Expo Router's route declarations satisfy the public component contract directly.
export type ExpoTabContract = AssertExpoTabs<{
  Tabs: typeof import('expo-router/js-tabs').Tabs
  NativeTabs: typeof import('expo-router/native-tabs').NativeTabs
}>
type AssertExpoTabs<T extends import('../src/tabs').TabRouter> = T

export type ExpoStackContract = AssertExpoStack<typeof import('expo-router').Stack>
type AssertExpoStack<
  T extends import('../src/stackHosts').NavigationStackHosts['Stack'],
> = T
