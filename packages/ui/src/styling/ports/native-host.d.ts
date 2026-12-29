import type { TextInputProps as InputProps } from '../types/native/legacy'
import type { observePreferences } from '../../runtime/ports/device-preferences'
import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'
import type { Links } from '../../../../contracts/src/device/links'
import type { GestureResponderHandlers } from '../types/native'
import type { PanResponderConfig } from './pan'
import type { presentAlert } from '../../runtime/ports/alerts'
import type { createFrameClock } from '../../runtime/ports/device-frames'
import type { ComponentType, ForwardRefExoticComponent, RefAttributes } from 'react'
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

type Host<P, H = ViewInstance> = ForwardRefExoticComponent<P & RefAttributes<H>>
export type View = ViewInstance
export const View: Host<ViewProps>
export const Image: ImageType
export type TextInputProps = InputProps &
  Pick<
    ViewProps,
    | 'nextFocusUp'
    | 'nextFocusDown'
    | 'nextFocusForward'
    | 'nextFocusLeft'
    | 'nextFocusRight'
  >
export const Text: Host<TextProps>
export const TextInput: Host<TextInputProps, TextInputInstance> & {
  State?: { currentlyFocusedInput?(): TextInputInstance | null }
}
export const ScrollView: Host<ScrollViewProps, ScrollViewInstance>
export const Pressable: Host<PressableProps>
export const Switch: Host<SwitchProps>
export const RefreshControl: ComponentType<{ refreshing: boolean; onRefresh(): void }>
export const ActivityIndicator: ComponentType<
  ViewProps & {
    color?: ColorValue | null
    size?: 'small' | 'large' | number
    animating?: boolean
    hidesWhenStopped?: boolean
  }
>
export const Platform: {
  OS: 'android' | 'ios' | 'web'
  Version: string | number
  isPad?: boolean
  isTV?: boolean
}
export const I18nManager: { isRTL: boolean; doLeftAndRightSwapInRTL?: boolean }
export const PixelRatio: {
  get(): number
  getFontScale(): number
  roundToNearestPixel(n: number): number
}
export function findNodeHandle(node: unknown): number | null
export const StyleSheet: {
  flatten<T>(
    style?: StyleProp<T>
  ): Exclude<T, StyleProp<never> | readonly unknown[]> | undefined
  hairlineWidth: number
  absoluteFill: ViewStyle
}
export function PlatformColor(...names: string[]): ColorValue
export function processColor(color?: ColorValue): number | object | null | undefined
export function useColorScheme(): 'light' | 'dark' | null
type DimensionsValue = { width: number; height: number; scale: number; fontScale: number }
export const Dimensions: {
  get(key: 'window' | 'screen'): DimensionsValue
  addEventListener(
    name: 'change',
    receive: (event: { window: DimensionsValue; screen: DimensionsValue }) => void
  ): { remove(): void }
}
export function useWindowDimensions(): DimensionsValue
export const AccessibilityInfo: ReturnType<Parameters<typeof observePreferences>[2]> & {
  addEventListener(event: string, receive: (enabled: boolean) => void): { remove(): void }
  isScreenReaderEnabled(): Promise<boolean>
  announceForAccessibility(text: string): void
  sendAccessibilityEvent(target: unknown, event: string): void
}

export const Alert: ReturnType<Parameters<typeof presentAlert>[6]> & {
  alert(title: string): void
}
export const AppState: ReturnType<Parameters<typeof createFrameClock>[2]>
export const Animated: { View: typeof View }
export const DeviceInfo: { getConstants(): { isEdgeToEdge?: boolean } }
export const Linking: Links
export const StatusBar: { currentHeight?: number }
export const UIManager: { hasViewManagerConfig?(name: string): boolean }
export const Keyboard: {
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
export const PanResponder: {
  create(config: PanResponderConfig): { panHandlers: GestureResponderHandlers }
}
