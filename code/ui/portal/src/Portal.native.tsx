import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import { useContext, useId, useLayoutEffect } from 'react'
import * as ReactNative from 'react-native'
import { createPortalWindow } from './modalHost'
import {
  getNativeCapabilities,
  resolveControl,
  useThemeScheme,
  useEvent,
  useMessages,
  View,
} from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { useStackedZIndex, ZIndexHardcodedContext } from '@thestralui/z-index-stack'
import { PortalItem } from './GorhomPortalItem'
import { PortalProvider } from './GorhomPortal'
import { hasPortalRelay, portalBinding } from './PortalRelay'
import { getStackedZIndexProps } from './helpers'
import {
  ManagedHostsContext,
  PortalRendererContext,
  usePortalHostName,
} from './portalRoot'
import type { PortalProps } from './PortalProps'
import { ParentRequests, usePortalClose } from './usePortalClose'

// react-native parses zIndex as a 32-bit int (RawValue casts number props to
// `int`), so anything above INT32_MAX wraps around silently — most notably
// Number.MAX_SAFE_INTEGER, which becomes -1 and renders the portal *behind*
// app content. Clamp so "as high as possible" stays as high as possible.
const MAX_INT32_Z_INDEX = 2147483647
const MIN_INT32_Z_INDEX = -2147483648

const LayerScope = nativeControlView('CommandScope')
const usePortalWindow = createPortalWindow(
  ReactNative,
  nativeControlView('PresentationPortal'),
  useThemeScheme
)

export const Portal = (propsIn: PortalProps) => {
  const direction = useDirection(undefined, null)
  const hostName = usePortalHostName()
  const teleport = useContext(PortalRendererContext) ?? !!portalBinding?.preservesContext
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
  const { handlers, requests, active, dismiss } = usePortalClose(
    visible,
    propsIn.onRequestClose,
    useEvent
  )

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
    resolveControl('Portal').kind === 'native'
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
  const renderWindow = usePortalWindow({
    modal: !!modal,
    retained: !!retained,
    open: !!open,
    readerHidden: !!hidden,
    dismiss,
  })
  // A linked relay moves its existing child inline. Teleport needs a bypass.
  if (passThrough && (teleport || !hasPortalRelay())) return <>{children}</>
  if (renderWindow) {
    return renderWindow(
      <PortalProvider rootHostName={`modal-${windowId}`}>{contents}</PortalProvider>,
      (props, status, children) => (
        <ReactNative.Modal {...props}>
          {status}
          {children}
        </ReactNative.Modal>
      )
    )
  }

  if (teleport && portalBinding) {
    return <portalBinding.Portal hostName={hostName}>{contents}</portalBinding.Portal>
  }

  // Managed items replay the contexts they leave behind.
  return (
    <PortalItem passThrough={passThrough} hostName={hostName}>
      {contents}
    </PortalItem>
  )
}
