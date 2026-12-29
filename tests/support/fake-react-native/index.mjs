import React from 'react'

const emtpyComponent = () => null

// real context: consumers (thestralui's useChildren) call React.useContext on it,
// the proxyWorm fallback object would break that
const TextAncestorContext = React.createContext(false)

function proxyWorm() {
  return new Proxy(
    {
      StyleSheet: {
        create(styles) {
          return styles
        },
        flatten(style) {
          return Array.isArray(style)
            ? Object.assign({}, ...style.flat(Infinity).filter(Boolean))
            : style
        },
      },
      unstable_TextAncestorContext: TextAncestorContext,
      AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) },
      AccessibilityInfo: {
        addEventListener: () => ({ remove() {} }),
        isScreenReaderEnabled: async () => false,
        isReduceMotionEnabled: async () => false,
        isBoldTextEnabled: async () => false,
        isReduceTransparencyEnabled: async () => false,
        isInvertColorsEnabled: async () => false,
        isGrayscaleEnabled: async () => false,
      },
      DeviceInfo: { getConstants: () => ({ isEdgeToEdge: false }) },
      UIManager: { hasViewManagerConfig: () => false },
      StatusBar: {},
      Alert: { alert() {} },
      Linking: { openURL: async () => {} },
      findNodeHandle: () => null,
      Switch: emtpyComponent,
      RefreshControl: emtpyComponent,
      ActivityIndicator: emtpyComponent,
      I18nManager: { isRTL: false },
      unstable_NativeText: 'RCTText',
      Platform: {
        OS: 'web',
      },
      processColor: (color) => color,
      PanResponder: { create: (handlers) => ({ panHandlers: handlers }) },
      Image: emtpyComponent,
      View: emtpyComponent,
      Text: emtpyComponent,
      TextInput: emtpyComponent,
      ScrollView: emtpyComponent,
      Dimensions: {
        get: () => ({ width: 1024, height: 768, scale: 2, fontScale: 1 }),
        addEventListener(_cb) {},
      },
      PixelRatio: {
        get: () => 2,
        getFontScale: () => 1,
        getPixelSizeForLayoutSize: (size) => Math.round(size * 2),
        roundToNearestPixel: (size) => Math.round(size * 2) / 2,
      },
      Appearance: {
        getColorScheme: () => 'light',
        addChangeListener: () => {},
        removeChangeListener: () => {},
      },
      addPoolingTo() {},
    },
    {
      get(target, key) {
        return Reflect.get(target, key) || proxyWorm()
      },
      apply() {
        return proxyWorm()
      },
    }
  )
}

const proxy = proxyWorm()
// browser entry exposes the hook call shape; Node ESM uses the native loader.
const usePressability = () => ({})
proxy.usePressability = usePressability

// Named exports that can be tree-shaken
export const I18nManager = proxy.I18nManager
export const unstable_NativeText = proxy.unstable_NativeText
export const AppState = proxy.AppState
export const AccessibilityInfo = proxy.AccessibilityInfo
export const DeviceInfo = proxy.DeviceInfo
export const UIManager = proxy.UIManager
export const StatusBar = proxy.StatusBar
export const Alert = proxy.Alert
export const Linking = proxy.Linking
export const Switch = proxy.Switch
export const RefreshControl = proxy.RefreshControl
export const ActivityIndicator = proxy.ActivityIndicator
export const Platform = proxy.Platform
export const PlatformColor = (...names) =>
  Platform.OS === 'android' ? { resource_paths: names } : { semantic: names }
proxy.PlatformColor = PlatformColor
export const PanResponder = proxy.PanResponder
export const processColor = proxy.processColor
export const StyleSheet = proxy.StyleSheet
export const Image = proxy.Image
export const View = proxy.View
export const Text = proxy.Text
export const TextInput = proxy.TextInput
export const ScrollView = proxy.ScrollView
export const Dimensions = proxy.Dimensions
export const PixelRatio = proxy.PixelRatio
export const Pressable = proxy.Pressable
export const Animated = proxy.Animated
export const Easing = proxy.Easing
export const Appearance = proxy.Appearance
export const useColorScheme = () => proxy.Appearance.getColorScheme()
export const findNodeHandle = proxy.findNodeHandle
export const unstable_batchedUpdates = proxy.unstable_batchedUpdates
export const unstable_TextAncestorContext = proxy.unstable_TextAncestorContext
export const codegenNativeCommands = () => ({})
export const codegenNativeComponent = () => emtpyComponent
export { usePressability }

// Default export
export default proxy
