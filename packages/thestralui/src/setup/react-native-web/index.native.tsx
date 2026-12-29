import { getPressability } from '@thestralui/native/input/pressability'
import {
  useResponderPress,
  createPanResponder,
} from '@thestralui/native/input/responders'
import { mobileControl } from '@thestralui/native/rendering/mobile-control'
import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native'

export * from '@thestralui/web/input/responder/index'
import { getResponderConfigIfDefined } from '@thestralui/web/input/responder/index'
export { View, Text } from './Hosts'
export {
  Animated,
  Dimensions,
  Keyboard,
  Linking,
  Platform,
  StyleSheet,
} from '@thestralui/native/rendering/primitives.native'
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
    NonNullable<ReturnType<typeof Native.usePressability>>
  >(config, usePressability)
}

// Preserve the callable compatibility export and load the host on first use.
export const PanResponder: (() => null) & {
  create: (options: Native.PanResponderCallbacks) => Native.PanResponderInstance
} = createPanResponder(
  (options: Native.PanResponderCallbacks): Native.PanResponderInstance =>
    Native.PanResponder.create(options)
)
export const Pressable: typeof Native.Pressable = mobileControl(() => Native.Pressable)
export const ActivityIndicator: typeof Native.ActivityIndicator = mobileControl(
  () => Native.ActivityIndicator
)
export const Switch: typeof Native.Switch = mobileControl(() => Native.Switch)
export const TextInput: typeof Native.TextInput = mobileControl(
  () => Native.TextInput,
  ['State']
)
export const ScrollView: typeof Native.ScrollView = mobileControl(
  () => Native.ScrollView,
  ['Context']
)
export const Image: typeof Native.Image = mobileControl(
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
