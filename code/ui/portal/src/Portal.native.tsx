import { useState } from 'react'
import { Modal, StatusBar, useColorScheme } from 'react-native'
import {
  getNativeCapabilities,
  resolveControl,
  useThemeScheme,
  View,
} from '@thestralui/core'
import { getPortal, NativePortal } from '@thestralui/native'
import { useStackedZIndex } from '@thestralui/z-index-stack'
import { GorhomPortalItem } from './GorhomPortalItem'
import { getStackedZIndexProps } from './helpers'
import { usePortalHostName } from './portalRoot'
import type { PortalProps } from './PortalProps'

// react-native parses zIndex as a 32-bit int (RawValue casts number props to
// `int`), so anything above INT32_MAX wraps around silently — most notably
// Number.MAX_SAFE_INTEGER, which becomes -1 and renders the portal *behind*
// app content. Clamp so "as high as possible" stays as high as possible.
const MAX_INT32_Z_INDEX = 2147483647

export const Portal = (propsIn: PortalProps) => {
  const hostName = usePortalHostName()
  const stackedZIndex = useStackedZIndex(getStackedZIndexProps(propsIn))
  const zIndex = Math.min(stackedZIndex, MAX_INT32_Z_INDEX)
  const {
    children,
    passThrough,
    accessibilityElementsHidden: hidden,
    accessibilityViewIsModal,
  } = propsIn

  const contents = (
    <View
      pointerEvents="box-none"
      position="absolute"
      inset={0}
      maxWidth="100%"
      zIndex={zIndex}
      passThrough={passThrough}
      accessibilityViewIsModal={accessibilityViewIsModal}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : undefined}
    >
      {children}
    </View>
  )

  if (
    hostName === 'root' &&
    accessibilityViewIsModal &&
    !passThrough &&
    !hidden &&
    getNativeCapabilities().platform === 'android' &&
    resolveControl('Portal').kind === 'native'
  ) {
    return propsIn.open === false ? null : (
      <AndroidModal onRequestClose={propsIn.onRequestClose}>{contents}</AndroidModal>
    )
  }
  const portalState = getPortal().state

  // use teleport if available (best option - preserves context)
  if (portalState.type === 'teleport') {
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
function AndroidModal({ children, onRequestClose }: PortalProps) {
  const [shown, setShown] = useState(false)
  const deviceScheme = useColorScheme()
  const scheme = useThemeScheme() ?? deviceScheme
  return (
    <Modal
      transparent
      visible
      onRequestClose={onRequestClose}
      onShow={() => setShown(true)}
    >
      {shown && (
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      )}
      {children}
    </Modal>
  )
}
