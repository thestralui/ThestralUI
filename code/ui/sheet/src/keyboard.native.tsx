import {
  createStyledHOC,
  getNativeCapabilities,
  useMedia,
  useComposedRefs,
  useThemeScheme,
  styled,
  View,
  type GetProps,
  type ThestralUIElement,
} from '@thestralui/core'
import { getSafeArea } from '@thestralui/native'
import { YStack } from '@thestralui/stacks'
import { useKeyboardFrame } from '@thestralui/web/keyboard-frame'
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  Animated,
  View as NativeView,
  DeviceInfo,
  findNodeHandle,
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native'

import { SafeAreaFrameContext, SafeAreaInsetsContext } from './useSafeAreaInsets.native'

const safeArea = getSafeArea()
function useLocalFrame() {
  return useContext(SafeAreaFrameContext)
}

function useSafeBottom() {
  // Providers are scoped to individual windows. Prefer their pair of values
  // over a snapshot last published by a sibling or a dismissed modal.
  const [useFrame] = useState(() => safeArea.state.useSafeAreaFrame ?? useLocalFrame)
  const localFrame = useFrame()
  const localInsets = useContext(SafeAreaInsetsContext)
  const globalFrame = useSyncExternalStore(safeArea.subscribe, safeArea.getFrame)
  const globalInsets = useSyncExternalStore(safeArea.subscribe, safeArea.getInsets)
  const frame = localFrame ?? globalFrame
  const inset = (localInsets ?? globalInsets).bottom
  return frame.height && inset ? frame.y + frame.height - inset : Infinity
}

const KeyboardOwner = createContext(false)
const contentKeys = [
  'alignContent',
  'alignItems',
  'flexDirection',
  'flexWrap',
  'justifyContent',
  'gap',
  'rowGap',
  'columnGap',
] as const

function splitContentStyle(style: ViewStyle) {
  const frame = { ...style }
  const content: ViewStyle = {}
  for (const key of contentKeys) {
    if (!(key in frame)) continue
    Object.assign(content, { [key]: frame[key] })
    delete frame[key]
  }
  if (frame.display === 'contents') frame.display = 'flex'
  return { frame, content }
}

// The safe-area switch affects measurement, so resolve its conditional
// boolean before computing the window edge.
function useSafeAreaEnabled(value: unknown) {
  const media = useMedia()
  const scheme = useThemeScheme()
  if (typeof value === 'boolean') return value
  let fallback = true
  let selected: boolean | undefined
  const matches = (key: string) =>
    key === 'default' ||
    key === 'native' ||
    key === Platform.OS ||
    key === scheme ||
    media[key]
  if (typeof value === 'string') {
    for (const clause of value.split(/\s+/)) {
      if (!clause) continue
      const conditions = clause.split(':')
      const enabled = conditions.pop() === 'true'
      if (!conditions.length || (conditions.length === 1 && conditions[0] === 'default'))
        fallback = enabled
      else if (conditions.every(matches)) selected = enabled
    }
  } else if (value && typeof value === 'object') {
    for (const [condition, branch] of Object.entries(value)) {
      const enabled = branch === true || branch === 'true'
      if (condition === 'default') fallback = enabled
      else if (condition.split(':').every(matches)) selected = enabled
    }
  }
  return selected ?? fallback
}

const KeyboardViewport = forwardRef<
  ThestralUIElement,
  GetProps<typeof View> & {
    includeBottomSafeArea?: boolean
    hostRender?: GetProps<typeof View>['render']
  }
>(function KeyboardViewport(
  { style, children, onLayout, hostRender, includeBottomSafeArea = true, ...props },
  forwardedRef
) {
  const host = useRef<ThestralUIElement>(null)
  const contentHost = useRef<React.ComponentRef<typeof NativeView>>(null)
  const localHeight = useRef(0)
  const expose = useComposedRefs<ThestralUIElement | null>(forwardedRef)
  const attach = useCallback(
    (node: ThestralUIElement | null) => {
      if (!node || !('setNativeProps' in node)) return expose(node)
      return expose(
        new Proxy(node, {
          get(target, key) {
            if (key !== 'setNativeProps') {
              const value = Reflect.get(target, key, target)
              return typeof value === 'function' ? value.bind(target) : value
            }
            return ({ style, ...rest }: { style?: ViewStyle }) => {
              if (!style) return node.setNativeProps(rest)
              const { frame, content } = splitContentStyle(
                StyleSheet.flatten(style) ?? {}
              )
              if (Object.keys(content).length)
                contentHost.current?.setNativeProps({ style: content })
              if (Object.keys(frame).length || Object.keys(rest).length)
                node.setNativeProps({ ...rest, style: frame })
            }
          },
        })
      )
    },
    [expose]
  )
  const ref = useComposedRefs(host, attach)
  const keyboard = useKeyboardFrame()
  const restingEdge = useSafeBottom()
  const safeEdge = useSafeAreaEnabled(includeBottomSafeArea) ? restingEdge : Infinity
  const [inset, setInset] = useState(0)
  const revision = useRef(0)

  const pending = useRef(false)
  const measure = useCallback(() => {
    const request = ++revision.current
    const node = host.current
    if (!node) return
    pending.current = true
    const measureWindow = (origin?: { x: number; y: number; windowID: string }) => {
      if (request !== revision.current || node !== host.current) return
      node.measureInWindow((x, y, width, height) => {
        if (request !== revision.current) return
        pending.current = false
        if (node !== host.current) return
        // Fabric subtracts the top system bar outside edge-to-edge mode.
        const screenX = x + (origin?.x ?? 0)
        const windowY =
          Platform.OS === 'android' &&
          DeviceInfo.getConstants().isEdgeToEdge === false &&
          y + height + (origin?.y ?? 0) + (StatusBar.currentHeight ?? 0) <=
            Dimensions.get('screen').height
            ? y + (StatusBar.currentHeight ?? 0)
            : y
        const screenBottom = windowY + (origin?.y ?? 0) + height
        const crossesKeyboard =
          keyboard &&
          (!('windowID' in keyboard) || keyboard.windowID === origin?.windowID) &&
          width > 0 &&
          keyboard.width > 0 &&
          keyboard.height > 0 &&
          screenX < keyboard.screenX + keyboard.width &&
          screenX + width > keyboard.screenX &&
          (screenBottom <= keyboard.screenY + keyboard.height ||
            keyboard.screenY + keyboard.height >= Dimensions.get('screen').height)
        // Safe-area coordinates stay window relative. Only the keyboard
        // intersects the view in screen coordinates.
        const covered = Math.max(
          y + height - safeEdge,
          crossesKeyboard ? screenBottom - keyboard.screenY : 0
        )
        const scale =
          localHeight.current > 0 && height > 0 ? localHeight.current / height : 1
        setInset(Math.max(0, Math.min(height, covered)) * scale)
      })
    }
    const bridge = getNativeCapabilities().modules.ThestralBehaviours
    const tag =
      keyboard && bridge?.keyboardWindow
        ? findNodeHandle(node as Parameters<typeof findNodeHandle>[0])
        : null
    if (tag == null) measureWindow()
    else bridge.keyboardWindow(tag).then(measureWindow, () => measureWindow())
  }, [keyboard, safeEdge])

  useLayoutEffect(() => {
    measure()
    // Scrolling an ancestor moves the window coordinates without changing
    // this view's Yoga layout. Only observe while the keyboard is present.
    const timer = keyboard
      ? setInterval(() => {
          if (!pending.current) measure()
        }, 100)
      : undefined
    // A new immediate measurement invalidates the previous generation.
    // A detached ref rejects outstanding replies on unmount.
    return () => clearInterval(timer)
  }, [measure, keyboard])

  // Keep the measured host stable. Its own sizing and padding stay in Yoga;
  // the content host lays out the children above the reserved bottom edge.
  const { frame, content } = splitContentStyle(
    StyleSheet.flatten(style as ViewStyle) ?? {}
  )
  const { collapsableChildren, ...outer } = props
  const Host: React.ElementType = hostRender ? View : NativeView
  const Content = Object.values(content).some(
    (value) => value && typeof value === 'object' && '__getValue' in value
  )
    ? Animated.View
    : NativeView
  return (
    <Host
      {...outer}
      {...(hostRender && { render: hostRender })}
      ref={ref}
      collapsable={false}
      style={frame}
      onLayout={(event: LayoutChangeEvent) => {
        localHeight.current = event.nativeEvent.layout.height
        onLayout?.(event)
        measure()
      }}
    >
      <Content
        ref={contentHost}
        collapsableChildren={collapsableChildren}
        pointerEvents={
          props.pointerEvents === 'box-none' || frame.pointerEvents === 'box-none'
            ? 'box-none'
            : undefined
        }
        style={{
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: 'auto',
          marginBottom: inset,
          ...content,
        }}
      >
        <KeyboardOwner.Provider value={true}>{children}</KeyboardOwner.Provider>
      </Content>
    </Host>
  )
})

const Frame = styled(
  YStack,
  { displayName: 'KeyboardAvoidingView', flex: 1 },
  { neverFlatten: true, neverSkipProps: { onClick: 1 } }
)

export const KeyboardAvoidingView: typeof import('./KeyboardAvoidingView').KeyboardAvoidingView =
  createStyledHOC(Frame, ({ render, ...props }: GetProps<typeof Frame>, ref) => {
    const nested = useContext(KeyboardOwner)
    return (
      <Frame
        {...props}
        ref={ref}
        render={nested ? render : <KeyboardViewport hostRender={render} />}
      />
    )
  })

export type KeyboardAvoidingViewProps = GetProps<typeof KeyboardAvoidingView>
