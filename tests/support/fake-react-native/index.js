const React = require('react')

// Create mock RN components that render as simple divs/spans for testing
// react-test-renderer will serialize these properly
const createMockComponent = (name) => {
  const Component = React.forwardRef((props, ref) => {
    const { children, style, ...rest } = props
    // Return a "View" element that react-test-renderer understands
    return React.createElement(name, { ...rest, style, ref }, children)
  })
  Component.displayName = name
  return Component
}

// For components that don't need to render (like Image)
const emtpyComponent = () => null

// Mock usePressability for testing - returns empty event handlers
const usePressabilityMock = () => ({})

let rendererPressability
function useRendererPressability(config) {
  if (!rendererPressability) {
    try {
      for (const peer of [
        'react-native/package.json',
        '@babel/core',
        '@react-native/babel-preset',
      ]) {
        require.resolve(peer)
      }
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error
      rendererPressability = usePressabilityMock
    }
    rendererPressability ??= require('./pressability')
  }
  return rendererPressability(config)
}

function Pressable(props) {
  const { children, style, onPressIn, onPressOut } = props
  const [pressed, setPressed] = React.useState(false)
  const tracksPressed = typeof style === 'function' || typeof children === 'function'
  const handlers = useRendererPressability({
    ...props,
    delayPressIn: props.unstable_pressDelay,
    pressRectOffset: props.pressRetentionOffset,
    onPressIn(event) {
      if (tracksPressed) setPressed(true)
      onPressIn?.(event)
    },
    onPressOut(event) {
      if (tracksPressed) setPressed(false)
      onPressOut?.(event)
    },
  })
  const state = { pressed: pressed || props.testOnly_pressed === true }
  return React.createElement(
    'Pressable',
    {
      // React 19 includes the caller's host ref in props.
      ...props,
      ...handlers,
      style: typeof style === 'function' ? style(state) : style,
    },
    typeof children === 'function' ? children(state) : children
  )
}

// real context: consumers (thestralui's useChildren) call React.useContext on it,
// the proxyWorm fallback object would break that
const TextAncestorContext = React.createContext(false)
const Animated = {
  createAnimatedComponent: (Component) => Component,
}
const Keyboard = {
  addListener: () => ({ remove: () => {} }),
  removeAllListeners: () => {},
  dismiss: () => {},
}
const useWindowDimensions = () => ({
  width: 1024,
  height: 768,
  scale: 2,
  fontScale: 1,
})
const PanResponder = {
  create: (handlers) => ({ panHandlers: handlers }),
}
const TurboModuleRegistry = {
  get: () => null,
}
const PixelRatio = {
  get: () => 2,
  getFontScale: () => 1,
  getPixelSizeForLayoutSize: (size) => Math.round(size * 2),
  roundToNearestPixel: (size) => Math.round(size * 2) / 2,
}
const codegenNativeCommands = () => ({})
const codegenNativeComponent = (name) => createMockComponent(name)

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
      Platform: {
        OS: 'web',
        select: (options) => options.web ?? options.default,
      },
      Image: emtpyComponent,
      View: createMockComponent('View'),
      Text: createMockComponent('Text'),
      TextInput: createMockComponent('TextInput'),
      ScrollView: createMockComponent('ScrollView'),
      FlatList: createMockComponent('FlatList'),
      Pressable,
      Animated,
      NativeModules: {},
      PanResponder,
      TurboModuleRegistry,
      PixelRatio,
      processColor: (color) => color,
      Dimensions: {
        get: () => ({ width: 1024, height: 768, scale: 2, fontScale: 1 }),
        addEventListener: () => ({ remove: () => {} }),
      },
      useWindowDimensions,
      Keyboard,
      Appearance: {
        getColorScheme: () => 'light',
        addChangeListener: () => {},
        removeChangeListener: () => {},
      },
      addPoolingTo() {},
      // Libraries/Pressability/usePressability mock
      Libraries: {
        Pressability: {
          usePressability: {
            default: usePressabilityMock,
          },
        },
      },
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

module.exports = proxy
module.exports.default = proxy
module.exports.Platform = proxy.Platform
module.exports.PlatformColor = (...names) =>
  proxy.Platform.OS === 'android' ? { resource_paths: names } : { semantic: names }
module.exports.StyleSheet = proxy.StyleSheet
module.exports.Image = proxy.Image
module.exports.View = proxy.View
module.exports.Text = proxy.Text
module.exports.TextInput = proxy.TextInput
module.exports.ScrollView = proxy.ScrollView
module.exports.FlatList = proxy.FlatList
module.exports.Pressable = proxy.Pressable
module.exports.Animated = proxy.Animated
module.exports.NativeModules = proxy.NativeModules
module.exports.PanResponder = proxy.PanResponder
module.exports.TurboModuleRegistry = proxy.TurboModuleRegistry
module.exports.PixelRatio = PixelRatio
module.exports.processColor = proxy.processColor
module.exports.Dimensions = proxy.Dimensions
module.exports.useWindowDimensions = useWindowDimensions
module.exports.Keyboard = Keyboard
module.exports.Appearance = proxy.Appearance
module.exports.useColorScheme = () => proxy.Appearance.getColorScheme()
module.exports.codegenNativeCommands = codegenNativeCommands
module.exports.codegenNativeComponent = codegenNativeComponent
// load the RN hook only when native code calls it; RN is an optional peer.
module.exports.usePressability = (...args) => require('./pressability')(...args)
