import { useDirection } from '@thestralui/ui/hooks/use-direction/index'
import { ButtonNestingContext } from '@thestralui/ui/components/layout/stack/index'
import { useContext, useId, useLayoutEffect, useRef } from 'react'
import { nativeHost as ReactNative } from '@thestralui/native/rendering/primitives.native'
import { createPortalWindow } from '@thestralui/native/overlay/modal'
import { getNativeCapabilities, resolveControl } from '../../constants/index'
import { useThemeScheme } from '@thestralui/ui/styling/theme/useThemeName'
import { useEvent } from '@thestralui/ui/runtime/event/index'
import { useMessages } from '@thestralui/ui/behaviors/messages/MessageProvider'
import { View } from '@thestralui/ui/styling/View'
import {
  ComponentContext,
  useConfiguration,
} from '@thestralui/ui/styling/ComponentContext'
import { nativeControlView } from '../../native/index'
import { useStackedZIndex, ZIndexHardcodedContext } from '../z-index-stack/index'
import { PortalItem } from '@thestralui/ui/behaviors/layering/portal/PortalItem'
import { PortalProvider } from '@thestralui/ui/behaviors/layering/portal/PortalRegistry'
import { portalBinding } from './PortalRelay'
import { getStackedZIndexProps } from '@thestralui/ui/behaviors/layering/portal/helpers'
import {
  ManagedHostsContext,
  NativePortalFrame,
  PortalRendererContext,
  usePortalHostName,
} from '@thestralui/ui/behaviors/layering/portal/portalRoot'
import type { PortalProps } from '@thestralui/ui/behaviors/layering/portal/PortalProps'
import {
  ParentRequests,
  usePortalClose,
} from '@thestralui/ui/behaviors/layering/portal/usePortalClose'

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
  const parentFrame = useContext(NativePortalFrame)
  const windowId = useId()
  const parent = useConfiguration()
  const windowBody = useRef<React.ComponentRef<typeof View>>(null)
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
          <NativePortalFrame.Provider value={passThrough ? parentFrame : windowId}>
            {children}
          </NativePortalFrame.Provider>
        </ButtonNestingContext.Provider>
      </ParentRequests.Provider>
    </ZIndexHardcodedContext.Provider>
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
  // A modal window already sits above the app. Its body must not cover
  // the sibling host where the window's nested popovers are painted.
  const contents = (
    <View
      ref={retained ? windowBody : undefined}
      collapsable={retained ? false : undefined}
      pointerEvents="box-none"
      position="absolute"
      direction={direction}
      inset={0}
      maxWidth="100%"
      zIndex={renderWindow ? 0 : zIndex}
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

  // A linked relay moves its existing child inline. Teleport needs a bypass.
  if (passThrough && (teleport || !portalBinding?.hasRelay)) return <>{children}</>
  if (renderWindow) {
    const windowContents = (
      <PortalProvider rootHostName={`modal-${windowId}`}>{contents}</PortalProvider>
    )
    // Fabric measures the retained body at its original location in the app.
    // Popovers need that origin to place an anchor in the dialog's coordinates.
    return renderWindow(
      retained ? (
        <ComponentContext.Provider {...parent} nativeOverlayRoot={windowBody}>
          {windowContents}
        </ComponentContext.Provider>
      ) : (
        windowContents
      ),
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
