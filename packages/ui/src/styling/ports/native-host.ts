import type { TextInputProps as InputProps } from '../types/native/legacy'
import type { observePreferences } from '../../runtime/ports/device-preferences'
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets'
import type { Links } from '@thestralui/contracts/device/links'
import type { GestureResponderHandlers } from '../types/native'
import type { PanResponderConfig } from './pan'
import type { presentAlert } from '../../runtime/ports/alerts'
import type { createFrameClock } from '../../runtime/ports/device-frames'
import type { ComponentType, RefAttributes } from 'react'
import type {
  ViewProps,
  ViewInstance,
  ViewStyle,
  TextProps,
  TextInputInstance,
  ScrollViewProps,
  ScrollViewInstance,
  StyleProp,
  ImageType,
  PressableProps,
  SwitchProps,
  ColorValue,
} from '../types/native'
export type {
  AccessibilityActionEvent,
  ColorValue,
  GestureResponderEvent,
  ImageLoadEvent,
  LayoutChangeEvent,
  LayoutRectangle,
  NativeScrollEvent,
  NativeSyntheticEvent,
  PanResponderGestureState,
  PressableProps,
  ScrollViewInstance,
  ScrollViewProps,
  StyleProp,
  TextLayoutEvent,
  TextProps,
  TextStyle,
  ViewInstance,
  ViewProps,
  ViewStyle,
} from '../types/native'

type Host<P, H = ViewInstance> = (props: P & RefAttributes<H>) => React.ReactNode
export type View = ViewInstance

export let View: Host<ViewProps>

export let Image: ImageType

export type TextInputProps = InputProps &
  Pick<
    ViewProps,
    | 'nextFocusUp'
    | 'nextFocusDown'
    | 'nextFocusForward'
    | 'nextFocusLeft'
    | 'nextFocusRight'
  >

export let Text: Host<TextProps>

export let TextInput: Host<TextInputProps, TextInputInstance> & {
  State?: { currentlyFocusedInput?(): ViewInstance | null | undefined }
}

export let ScrollView: Host<ScrollViewProps, ScrollViewInstance>

export let Pressable: Host<PressableProps>

export let Switch: Host<SwitchProps>

export let RefreshControl: ComponentType<{ refreshing: boolean; onRefresh(): void }>

export let ActivityIndicator: ComponentType<
  ViewProps & {
    color?: ColorValue | null
    size?: 'small' | 'large' | number
    animating?: boolean
    hidesWhenStopped?: boolean
  }
>

export let Platform: {
  OS: 'android' | 'ios' | 'web'
  Version: string | number
  isPad?: boolean
  isTV?: boolean
}

export let I18nManager: { isRTL: boolean; doLeftAndRightSwapInRTL?: boolean }

export let PixelRatio: {
  get(): number
  getFontScale(): number
  roundToNearestPixel(n: number): number
}

export let findNodeHandle: (node: unknown) => number | null

export let StyleSheet: {
  flatten<T>(
    style?: StyleProp<T>
  ): Exclude<T, StyleProp<never> | readonly unknown[]> | undefined
  hairlineWidth: number
  absoluteFill: ViewStyle
}

export let Appearance: { getColorScheme?(): string | null | undefined }

export let PlatformColor: (...names: string[]) => ColorValue

export let processColor: (color?: ColorValue) => number | object | null | undefined

export let useColorScheme: () => 'light' | 'dark' | null

type DimensionsValue = { width: number; height: number; scale: number; fontScale: number }

export let Dimensions: {
  get(key: 'window' | 'screen'): DimensionsValue
  addEventListener(
    name: 'change',
    receive: (event: { window: DimensionsValue; screen: DimensionsValue }) => void
  ): { remove(): void }
}

export let useWindowDimensions: () => DimensionsValue

export let AccessibilityInfo: ReturnType<Parameters<typeof observePreferences>[2]> & {
  addEventListener(event: string, receive: (enabled: boolean) => void): { remove(): void }
  isScreenReaderEnabled(): Promise<boolean>
  announceForAccessibility(text: string): void
  sendAccessibilityEvent(target: unknown, event: string): void
}

export let Alert: ReturnType<Parameters<typeof presentAlert>[6]> & {
  alert(title: string): void
}

export let AppState: ReturnType<Parameters<typeof createFrameClock>[2]>

export let Animated: { View: typeof View }

export let DeviceInfo: { getConstants(): { isEdgeToEdge?: boolean } }

export let Linking: Links

export let StatusBar: { currentHeight?: number }

export let UIManager: { hasViewManagerConfig?(name: string): boolean }

export let Keyboard: {
  dismiss(): void
  metrics(): KeyboardMetrics | undefined
  addListener(
    name:
      | 'keyboardWillShow'
      | 'keyboardWillHide'
      | 'keyboardDidShow'
      | 'keyboardDidHide'
      | 'keyboardDidChangeFrame',
    listener: (event: { endCoordinates: KeyboardMetrics }) => void
  ): { remove(): void }
}

export let PanResponder: {
  create(config: PanResponderConfig): { panHandlers: GestureResponderHandlers }
}

export function bindStylingPortsNativeHost(host: {
  View: typeof View
  Image: typeof Image
  Text: typeof Text
  TextInput: typeof TextInput
  ScrollView: typeof ScrollView
  Pressable: typeof Pressable
  Switch: typeof Switch
  RefreshControl: typeof RefreshControl
  ActivityIndicator: typeof ActivityIndicator
  Platform: typeof Platform
  I18nManager: typeof I18nManager
  PixelRatio: typeof PixelRatio
  findNodeHandle: typeof findNodeHandle
  StyleSheet: typeof StyleSheet
  Appearance: typeof Appearance
  PlatformColor: typeof PlatformColor
  processColor: typeof processColor
  useColorScheme: typeof useColorScheme
  Dimensions: typeof Dimensions
  useWindowDimensions: typeof useWindowDimensions
  AccessibilityInfo: typeof AccessibilityInfo
  Alert: typeof Alert
  AppState: typeof AppState
  Animated: typeof Animated
  DeviceInfo: typeof DeviceInfo
  Linking: typeof Linking
  StatusBar: typeof StatusBar
  UIManager: typeof UIManager
  Keyboard: typeof Keyboard
  PanResponder: typeof PanResponder
}) {
  ;({
    View,
    Image,
    Text,
    TextInput,
    ScrollView,
    Pressable,
    Switch,
    RefreshControl,
    ActivityIndicator,
    Platform,
    I18nManager,
    PixelRatio,
    findNodeHandle,
    StyleSheet,
    Appearance,
    PlatformColor,
    processColor,
    useColorScheme,
    Dimensions,
    useWindowDimensions,
    AccessibilityInfo,
    Alert,
    AppState,
    Animated,
    DeviceInfo,
    Linking,
    StatusBar,
    UIManager,
    Keyboard,
    PanResponder,
  } = host)
}
