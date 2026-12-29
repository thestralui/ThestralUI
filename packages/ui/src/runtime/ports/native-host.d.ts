import type { ComponentType, RefAttributes } from 'react'
import type {
  ViewProps,
  ViewInstance,
  TextProps,
  TextInputProps,
  TextInputInstance,
  ScrollViewProps,
  ScrollViewInstance,
  ImageProps,
  PressableProps,
  SwitchProps,
  ColorValue,
} from '../../styling/types/native'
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
  TextInputProps,
  TextLayoutEvent,
  TextProps,
  TextStyle,
  ViewInstance,
  ViewProps,
  ViewStyle,
} from '../../styling/types/native'

type Host<P, H = ViewInstance> = ComponentType<P & RefAttributes<H>>
export const View: Host<ViewProps>
export const Text: Host<TextProps>
export const TextInput: Host<TextInputProps, TextInputInstance>
export const ScrollView: Host<ScrollViewProps, ScrollViewInstance>
export const Image: Host<ImageProps>
export const Pressable: Host<PressableProps>
export const Switch: Host<SwitchProps>
export const RefreshControl: ComponentType<{ refreshing: boolean; onRefresh(): void }>
export const ActivityIndicator: ComponentType<{
  color?: ColorValue
  size?: string | number
}>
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
  flatten<T>(style: T): NonNullable<T extends readonly (infer Item)[] ? Item : T>
  hairlineWidth: number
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
export const AccessibilityInfo: {
  addEventListener(event: string, receive: (enabled: boolean) => void): { remove(): void }
  isScreenReaderEnabled(): Promise<boolean>
  announceForAccessibility(text: string): void
  sendAccessibilityEvent(target: unknown, event: string): void
}
