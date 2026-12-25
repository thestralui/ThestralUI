import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import { createContext, useContext, useId, useLayoutEffect, useState } from 'react'
import * as ReactNative from 'react-native'
import { StatusBar, useColorScheme } from 'react-native'
import {
  getNativeCapabilities,
  resolveControl,
  useThemeScheme,
  useEvent,
  useMessages,
  View,
} from '@thestralui/core'
import { getPortal, nativeControlView, NativePortal } from '@thestralui/native'
import { useStackedZIndex, ZIndexHardcodedContext } from '@thestralui/z-index-stack'
import { GorhomPortalItem } from './GorhomPortalItem'
import { PortalProvider } from './GorhomPortal'
import { hasPortalRelay } from './PortalRelay'
import { getStackedZIndexProps } from './helpers'
import {
  ManagedHostsContext,
  PortalRendererContext,
  usePortalHostName,
} from './portalRoot'
import type { PortalProps } from './PortalProps'

// react-native parses zIndex as a 32-bit int (RawValue casts number props to
// `int`), so anything above INT32_MAX wraps around silently — most notably
// Number.MAX_SAFE_INTEGER, which becomes -1 and renders the portal *behind*
// app content. Clamp so "as high as possible" stays as high as possible.
const MAX_INT32_Z_INDEX = 2147483647
const MIN_INT32_Z_INDEX = -2147483648

// Back is delivered to the enclosing Android Modal rather than BackHandler.
// Keep the open descendants in presentation order, local to each window.
type CloseRequest = () => void
const ParentRequests = createContext<Set<CloseRequest> | null>(null)
const LayerScope = nativeControlView('CommandScope')
const RetainedWindow = nativeControlView('PresentationPortal')

export const Portal = (propsIn: PortalProps) => {
  const direction = useDirection(undefined, null)
  const hostName = usePortalHostName()
  const teleport =
    useContext(PortalRendererContext) ?? getPortal().state.type === 'teleport'
  const windowId = useId()
  const stackedZIndex = useStackedZIndex(getStackedZIndexProps(propsIn))
  const zIndex = Math.max(MIN_INT32_Z_INDEX, Math.min(stackedZIndex, MAX_INT32_Z_INDEX))
  const {
    children,
    passThrough,
    accessibilityElementsHidden: hidden,
    accessibilityViewIsModal,
  } = propsIn

  const visible = !hidden && !passThrough && propsIn.open !== false
  const hosts = useContext(ManagedHostsContext)
  const markModal = hosts?.markModal
  const isolateHost = teleport && accessibilityViewIsModal && visible
  useLayoutEffect(() => {
    if (isolateHost) return markModal?.(hostName)
  }, [markModal, hostName, isolateHost])

  const messages = useMessages()
  const parent = useContext(ParentRequests)
  const [handlers] = useState(() => new Set<CloseRequest>())
  const [requests] = useState(() => new Set<CloseRequest>())
  const dismiss = useEvent(() => {
    const child = Array.from(requests).at(-1) ?? Array.from(handlers).at(-1)
    if (child) child()
    else propsIn.onRequestClose?.()
  })
  const active = visible && !!propsIn.onRequestClose
  useLayoutEffect(() => {
    if (!parent || !active) return
    parent.add(dismiss)
    return () => {
      parent.delete(dismiss)
    }
  }, [active, dismiss, parent])

  const nested = useContext(ButtonNestingContext)
  const content = (
    <ZIndexHardcodedContext.Provider value={zIndex}>
      <ParentRequests.Provider value={requests}>
        <ButtonNestingContext.Provider value={!!passThrough && nested}>
          {children}
        </ButtonNestingContext.Provider>
      </ParentRequests.Provider>
    </ZIndexHardcodedContext.Provider>
  )
  const contents = (
    <View
      pointerEvents="box-none"
      position="absolute"
      direction={direction}
      inset={0}
      maxWidth="100%"
      zIndex={zIndex}
      passThrough={passThrough}
      style={propsIn.style as React.ComponentProps<typeof View>['style']}
      accessibilityViewIsModal={accessibilityViewIsModal}
      onAccessibilityEscape={active ? dismiss : undefined}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : undefined}
    >
      {!passThrough && (accessibilityViewIsModal != null || propsIn.onRequestClose) ? (
        <LayerScope
          layer="portal"
          // Frozen children stay under this inactive owner throughout exit.
          handlers={!visible || propsIn.onRequestClose ? handlers : undefined}
          title={messages['dialog.close']}
          onEscape={active ? dismiss : undefined}
          containsFocus={visible && accessibilityViewIsModal}
        >
          {content}
        </LayerScope>
      ) : (
        content
      )}
    </View>
  )

  const capability = getNativeCapabilities()
  const androidRoot =
    (hosts?.isRoot ?? hostName === 'root') &&
    !passThrough &&
    capability.platform === 'android'
  const modal =
    androidRoot &&
    accessibilityViewIsModal &&
    !hidden &&
    resolveControl('Portal').kind === 'native' &&
    'Modal' in ReactNative
  // A nested sheet temporarily removes reader modality from its parent.
  // Keep the same owner and window while the child is using it.
  const retained =
    androidRoot &&
    capability.modules.ThestralMaterial?.retainedPortals &&
    (accessibilityViewIsModal ||
      (accessibilityViewIsModal != null &&
        propsIn.hidden != null &&
        propsIn.onRequestClose))
  const open = retained
    ? !propsIn.hidden && propsIn.open !== false
    : modal && propsIn.open !== false
  const [shown, setShown] = useState(false)
  const [viewport, setViewport] = useState<{ width: number; height: number }>()
  // A portal may stay mounted between presentations. Each window needs its own onShow.
  if (!open && shown) setShown(false)
  // A linked relay moves its existing child inline. Teleport needs a bypass.
  if (passThrough && (teleport || !hasPortalRelay())) return <>{children}</>
  if (retained) {
    return (
      <RetainedWindow
        open={open}
        readerHidden={!open || !!hidden}
        style={{ position: 'absolute', ...(viewport ?? { inset: 0 }) }}
        pointerEvents="box-none"
        onViewport={({
          nativeEvent,
        }: {
          nativeEvent: { width: number; height: number }
        }) => {
          setViewport({ width: nativeEvent.width, height: nativeEvent.height })
          setShown(true)
        }}
        onRequestClose={dismiss}
      >
        {shown && open && <ModalStatusBar />}
        <PortalProvider rootHostName={`modal-${windowId}`}>{contents}</PortalProvider>
      </RetainedWindow>
    )
  }
  if (modal) {
    return open ? (
      <ReactNative.Modal
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        visible
        onRequestClose={dismiss}
        onShow={() => setShown(true)}
      >
        {shown && <ModalStatusBar />}
        <PortalProvider rootHostName={`modal-${windowId}`}>{contents}</PortalProvider>
      </ReactNative.Modal>
    ) : null
  }

  // use teleport if available (best option - preserves context)
  if (teleport) {
    return <NativePortal hostName={hostName}>{contents}</NativePortal>
  }

  // fall back to Gorhom portal system (JS-based, needs context re-propagation)
  return (
    <GorhomPortalItem passThrough={passThrough} hostName={hostName}>
      {contents}
    </GorhomPortalItem>
  )
}

// React Native registers a separate window for Android modals. Apply the surface
// contrast once that window exists and pop the entry when the modal closes.
function ModalStatusBar() {
  const deviceScheme = useColorScheme()
  const scheme = useThemeScheme() ?? deviceScheme
  return <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
}
