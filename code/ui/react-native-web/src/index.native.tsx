import { createElement, memo, type ComponentType, type ReactNode } from 'react'
import * as Native from 'react-native'

export * from '@thestralui/react-native-use-responder-events'
import { getResponderConfigIfDefined } from '@thestralui/react-native-use-responder-events'
import {
  Text as BaseText,
  View as BaseView,
  type TextProps,
  type ViewProps,
  type ThestralUIComponent,
  type TextNonStyleProps,
  type TextStylePropsBase,
  type StackNonStyleProps,
  type StackStyleBase,
} from '@thestralui/web'
export {
  Animated,
  Dimensions,
  Keyboard,
  Linking,
  Platform,
  StyleSheet,
} from 'react-native'
export type { DisplayMetrics } from './Dimensions'

type WithChildren<Props> = Omit<Props, 'children'> & { children?: ReactNode }

export type View = BaseView
export const View: ThestralUIComponent<
  WithChildren<ViewProps>,
  View,
  WithChildren<StackNonStyleProps>,
  StackStyleBase
> = BaseView

export type Text = BaseText
export const Text: ThestralUIComponent<
  WithChildren<TextProps>,
  Text,
  WithChildren<TextNonStyleProps>,
  TextStylePropsBase
> = BaseText

export type PressResponderConfig = Pick<
  Native.PressabilityConfig,
  'cancelable' | 'disabled' | 'delayLongPress' | 'onLongPress' | 'onPress' | 'onPressMove'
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
  const {
    delayPressStart,
    delayPressEnd,
    onPressStart,
    onPressEnd,
    onPressChange,
    ...rest
  } = config
  const usePressability: typeof Native.usePressability =
    Native.usePressability ??
    (Native as { default?: typeof Native }).default?.usePressability ??
    require('react-native/Libraries/Pressability/usePressability').default
  return usePressability({
    ...rest,
    delayPressIn: delayPressStart,
    delayPressOut: delayPressEnd,
    onPressIn(event) {
      onPressStart?.(event)
      onPressChange?.(true)
    },
    onPressOut(event) {
      onPressEnd?.(event)
      onPressChange?.(false)
    },
  })
}

// Preserve the callable compatibility export. Only the gesture factory
// needs to load the platform responder.
export const PanResponder = Object.assign(() => null, {
  create: (options: Native.PanResponderCallbacks): Native.PanResponderInstance =>
    Native.PanResponder.create(options),
})

// React Native exposes its controls through lazy getters. Loading a utility
// from this entry must not initialize unrelated native view managers. Resolve
// each control only at render time or when a caller requests one of its APIs.
type StaticKey<T> = T extends unknown ? keyof T : never

function mobileControl<T extends ComponentType<any>>(
  load: () => T,
  statics: StaticKey<T>[] = []
): T {
  const Control = memo(function MobileControl(props) {
    // React 19 forwards the ref with the other props. Keep function styles
    // intact and leave the imperative handle on the original native child.
    return createElement(load(), props)
  })
  for (const key of statics) {
    Object.defineProperty(Control, key, {
      enumerable: true,
      get: () => Reflect.get(load(), key),
    })
  }
  return Control as unknown as T
}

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
