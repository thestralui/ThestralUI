import { createContext } from 'react'

export { createElement as unstable_createElement } from '../rendering/createElement/index'
export {
  AccessibilityUtil,
  canUseDOM,
  clickProps,
  createDOMProps,
  dismissKeyboard,
  flattenStyle,
  ImageLoader,
  InteractionManager,
  isWebColor,
  LocaleProvider,
  mergeRefs,
  normalizeColor,
  Platform,
  processColor,
  processStyle,
  StyleSheet,
  TextAncestorContext,
  UIManager,
  useEvent,
  useHover,
  useLayoutEffect,
  useMergeRefs,
  usePlatformMethods,
} from '../rendering/dom'
export { render } from '../rendering/render/index'
export { NativeModules } from './NativeModules/index'

// react-native
export { default as NativeEventEmitter } from './vendor/react-native/EventEmitter/NativeEventEmitter'
export * as TurboModuleRegistry from './vendor/react-native/TurboModule/TurboModuleRegistry'

// APIs
export { AccessibilityInfo } from '../device/AccessibilityInfo/index'
export { Alert } from './Alert/index'
export { Appearance } from '../environment/Appearance/index'
export { AppRegistry } from '../rendering/AppRegistry/index'
export { AppState } from './AppState/index'
export { BackHandler } from './BackHandler/index'
export { Clipboard } from '../device/Clipboard/index'
export { DeviceInfo } from './DeviceInfo/index'
export { DeviceEmitter } from './DeviceEmitter'
export { DeviceEmitter as DeviceEventEmitter } from './DeviceEmitter'
export { Dimensions } from '../environment/Dimensions'
export { I18nManager } from '../environment/I18nManager/index'
export { Keyboard } from '../environment/Keyboard/index'

export { Linking } from '../device/Linking/index'
export { PanResponder } from './PanResponder/index'
export { PixelRatio } from '../environment/PixelRatio/index'
export { Share } from '../device/Share/index'
export { Vibration } from './Vibration/index'

// unimplemented
export { UnimplementedView as DrawerLayoutAndroid } from './UnimplementedView'
export { UnimplementedView as Switch } from './UnimplementedView'
export { UnimplementedView as VirtualizedList } from './UnimplementedView'
export { UnimplementedView as FlatList } from './UnimplementedView'
export { UnimplementedView as TouchableHighlight } from './UnimplementedView'
export { UnimplementedView as TouchableNativeFeedback } from './UnimplementedView'
export { UnimplementedView as SectionList } from './UnimplementedView'

export {
  TouchableOpacity as Touchable,
  TouchableOpacity,
} from '../input/TouchableOpacity'
export { TouchableWithoutFeedback } from '../input/TouchableWithoutFeedback'

// components
export { ActivityIndicator } from '../rendering/ActivityIndicator/index'
export { Image } from '../rendering/Image/index'
export { ImageBackground } from '../rendering/ImageBackground/index'
export { KeyboardAvoidingView } from './KeyboardAvoidingView/index'
export { Modal } from './Modal/index'
export { Pressable } from '../input/Pressable/index'
export { RefreshControl } from '../rendering/RefreshControl/index'
export { SafeAreaView } from '../rendering/SafeAreaView/index'
export { ScrollView } from '../rendering/ScrollView/index'
export type { ScrollViewRef, ScrollViewMethods } from '../rendering/ScrollView/index'
export { StatusBar } from './StatusBar/index'
export { Text } from '../rendering/Text/index'
export { TextInput } from '../rendering/TextInput/index'
export { View } from '../rendering/View/index'
export { LogBox } from './LogBox/index'

// hooks
export { useColorScheme } from '../environment/useColorScheme/index'
export { useLocaleContext } from './useLocaleContext/index'
export { useWindowDimensions } from '../environment/useWindowDimensions/index'

// // useful internals
export * from '../rendering/dom'

export function requireNativeComponent(_name: string) {
  return function FakeComponent() {
    return null
  }
}

import { View as _View } from '../rendering/View/index'
import { Text as _Text } from '../rendering/Text/index'
import { Image as _Image } from '../rendering/Image/index'
import { ScrollView as _ScrollView } from '../rendering/ScrollView/index'

// minimal stub for Animated.Value that holds a number and supports listeners
class AnimatedValue {
  _value: number
  _offset: number
  _listeners: Record<string, (state: { value: number }) => void>
  _nextId: number

  constructor(value: number = 0) {
    this._value = value
    this._offset = 0
    this._listeners = {}
    this._nextId = 0
  }

  setValue(value: number) {
    this._value = value
    this._notifyListeners()
  }

  setOffset(offset: number) {
    this._offset = offset
  }

  flattenOffset() {
    this._value += this._offset
    this._offset = 0
  }

  extractOffset() {
    this._offset = this._value
    this._value = 0
  }

  addListener(callback: (state: { value: number }) => void): string {
    const id = String(this._nextId++)
    this._listeners[id] = callback
    return id
  }

  removeListener(id: string) {
    delete this._listeners[id]
  }

  removeAllListeners() {
    this._listeners = {}
  }

  stopAnimation(callback?: (value: number) => void) {
    callback?.(this._value)
  }

  resetAnimation(callback?: (value: number) => void) {
    callback?.(this._value)
  }

  interpolate(_config: any) {
    return new AnimatedValue(this._value)
  }

  _notifyListeners() {
    for (const key in this._listeners) {
      this._listeners[key]({ value: this._value })
    }
  }

  __getValue() {
    return this._value + this._offset
  }
}

class AnimatedValueXY {
  x: AnimatedValue
  y: AnimatedValue

  constructor(value?: { x?: number; y?: number }) {
    this.x = new AnimatedValue(value?.x ?? 0)
    this.y = new AnimatedValue(value?.y ?? 0)
  }

  setValue(value: { x: number; y: number }) {
    this.x.setValue(value.x)
    this.y.setValue(value.y)
  }

  setOffset(offset: { x: number; y: number }) {
    this.x.setOffset(offset.x)
    this.y.setOffset(offset.y)
  }

  flattenOffset() {
    this.x.flattenOffset()
    this.y.flattenOffset()
  }

  stopAnimation(callback?: (value: { x: number; y: number }) => void) {
    callback?.({ x: this.x._value, y: this.y._value })
  }

  addListener(callback: (value: { x: number; y: number }) => void): string {
    const xId = this.x.addListener(() => {
      callback({ x: this.x._value, y: this.y._value })
    })
    this.y.addListener(() => {
      callback({ x: this.x._value, y: this.y._value })
    })
    return xId
  }

  removeAllListeners() {
    this.x.removeAllListeners()
    this.y.removeAllListeners()
  }

  getLayout() {
    return { left: this.x, top: this.y }
  }

  getTranslateTransform() {
    return [{ translateX: this.x }, { translateY: this.y }]
  }
}

const noopAnim = {
  start: (cb?: any) => cb?.({ finished: true }),
  stop: () => {},
  reset: () => {},
}

// minimal stub for Animated - uses real components so props get filtered
export const Animated = {
  View: _View,
  Text: _Text,
  Image: _Image,
  ScrollView: _ScrollView,
  FlatList: _View,
  SectionList: _View,
  Value: AnimatedValue,
  ValueXY: AnimatedValueXY,
  timing: () => noopAnim,
  spring: () => noopAnim,
  decay: () => noopAnim,
  sequence: () => noopAnim,
  parallel: () => noopAnim,
  stagger: () => noopAnim,
  loop: () => noopAnim,
  event: () => () => {},
  add: (_a: any, _b: any) => new AnimatedValue(0),
  subtract: (_a: any, _b: any) => new AnimatedValue(0),
  multiply: (_a: any, _b: any) => new AnimatedValue(0),
  divide: (_a: any, _b: any) => new AnimatedValue(0),
  modulo: (_a: any, _b: any) => new AnimatedValue(0),
  diffClamp: (_a: any, _min: number, _max: number) => new AnimatedValue(0),
  delay: () => noopAnim,
  createAnimatedComponent: (c: any) => c,
}

// minimal stub for Easing - satisfies imports but does nothing
export const Easing = {
  step0: () => 0,
  step1: () => 1,
  linear: (t: number) => t,
  ease: (t: number) => t,
  quad: (t: number) => t * t,
  cubic: (t: number) => t * t * t,
  poly: () => (t: number) => t,
  sin: (t: number) => t,
  circle: (t: number) => t,
  exp: (t: number) => t,
  elastic: () => (t: number) => t,
  back: () => (t: number) => t,
  bounce: (t: number) => t,
  bezier: () => (t: number) => t,
  in: (fn: any) => fn,
  out: (fn: any) => fn,
  inOut: (fn: any) => fn,
}

export const findNodeHandle = (_component: any) => {
  throw new Error('not supported - use ref instead')
}

// compat with rn:
export { unstable_batchedUpdates } from 'react-dom'

export const RootTagContext = createContext(null)
