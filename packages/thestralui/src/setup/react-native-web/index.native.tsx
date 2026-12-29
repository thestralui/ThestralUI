import { getPressability } from '@thestralui/native/input/pressability'
import {
  useResponderPress,
  createPanResponder,
} from '@thestralui/native/input/responders'
import { mobileControl } from '@thestralui/native/rendering/mobile-control'
import type * as Device from 'react-native'
import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native'

export * from '@thestralui/web/input/responder/index'
import { getResponderConfigIfDefined } from '@thestralui/web/input/responder/index'
export { View, Text } from './Hosts'
export const Animated: typeof Device.Animated = Native.Animated
export const Dimensions: typeof Device.Dimensions = Native.Dimensions
export const Keyboard: typeof Device.Keyboard = Native.Keyboard
export const Linking: typeof Device.Linking = Native.Linking
export const Platform: typeof Device.Platform = Native.Platform
export const StyleSheet: typeof Device.StyleSheet = Native.StyleSheet
export type { DisplayMetrics } from '@thestralui/web/environment/visual-dimensions'

export type PressResponderConfig = Partial<
  Pick<
    Native.PressabilityConfig,
    | 'cancelable'
    | 'disabled'
    | 'delayLongPress'
    | 'onLongPress'
    | 'onPress'
    | 'onPressMove'
  >
> & {
  delayPressStart?: number
  delayPressEnd?: number
  onPressStart?: Native.PressabilityConfig['onPressIn']
  onPressEnd?: Native.PressabilityConfig['onPressOut']
  onPressChange?: (active: boolean) => void
}

// React Native registers responder callbacks on the host during commit.
// Return the host props instead of installing browser document listeners.
export function useResponderEvents(
  _hostRef: unknown,
  config: Native.GestureResponderHandlers = {}
) {
  return getResponderConfigIfDefined(
    config as Parameters<typeof getResponderConfigIfDefined>[0]
  ) as Native.GestureResponderHandlers
}

export function usePressEvents(_hostRef: unknown, config: PressResponderConfig = {}) {
  const usePressability = getPressability()
  return useResponderPress<
    Native.GestureResponderEvent,
    NonNullable<ReturnType<typeof Device.usePressability>>
  >(config, usePressability)
}

// Preserve the callable compatibility export and load the host on first use.
export const PanResponder: (() => null) & {
  create: (options: Native.PanResponderCallbacks) => Native.PanResponderInstance
} = createPanResponder(
  (options: Native.PanResponderCallbacks): Native.PanResponderInstance =>
    Native.PanResponder.create(options)
)
export const Pressable: typeof Device.Pressable = mobileControl(() => Native.Pressable)
export const ActivityIndicator: typeof Device.ActivityIndicator = mobileControl(
  () => Native.ActivityIndicator
)
export const Switch: typeof Device.Switch = mobileControl(() => Native.Switch)
export const TextInput: typeof Device.TextInput = mobileControl(
  () => Native.TextInput,
  ['State']
)
export const ScrollView: typeof Device.ScrollView = mobileControl(
  () => Native.ScrollView,
  ['Context']
)
export const Image: typeof Device.Image = mobileControl(
  () => Native.Image,
  [
    'getSize',
    'getSizeWithHeaders',
    'prefetch',
    'prefetchWithMetadata',
    'queryCache',
    'resolveAssetSource',
    'abortPrefetch',
  ]
)
