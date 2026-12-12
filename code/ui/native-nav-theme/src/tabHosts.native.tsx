import { cloneElement, useState, type ComponentType, type ComponentProps } from 'react'
import { Platform, type NativeSyntheticEvent, type ScrollViewProps } from 'react-native'
import { View } from './navigationPrimitives'
import { SafeAreaView, Split, ScrollViewMarker } from 'react-native-screens/experimental'
import type { TabHosts } from './tabHosts'
import { scrollViewportForOverlay } from './navigationScroll'

export function getTabHosts(): TabHosts | undefined {
  if (Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26) {
    return {
      split: Split,
    }
  }
}

function getScrollRegion() {
  if (
    !(globalThis as any).expo?.modules?.ThestralNavigationTypography
      ?.scrollRegistrationAvailable
  )
    return
  try {
    return require('expo-modules-core').requireNativeViewManager(
      'ThestralNavigationTypography',
      'NavigationScrollRegionView'
    ) as ComponentType<
      ComponentProps<typeof View> & {
        avoidTabAccessory?: boolean
        onViewportInset?: (event: NativeSyntheticEvent<ViewportInset>) => void
      }
    >
  } catch {
    return
  }
}
const ScrollRegion = getScrollRegion()
type ViewportInset = { bottom: number; automaticBottom?: number; keyboardBottom?: number }
const fill = { flex: 1 }
const physical = { flex: 1, direction: 'ltr' } as const
export function SystemScrollContent({
  children,
  avoidTabAccessory,
  minimumBottomInset = 0,
}: {
  children: React.ReactElement<ScrollViewProps>
  avoidTabAccessory?: boolean
  minimumBottomInset?: number
}) {
  const [inset, setInset] = useState<ViewportInset>({ bottom: 0 })
  const measured =
    (avoidTabAccessory || minimumBottomInset > 0) &&
    Boolean(
      (globalThis as any).expo?.modules?.ThestralNavigationTypography
        ?.scrollViewportAvailable
    )
  const overlay = Math.max(minimumBottomInset, measured ? inset.bottom : 0)
  const { markerStyle, scrollProps } = scrollViewportForOverlay(
    children.props,
    overlay,
    inset.automaticBottom,
    measured ? inset.keyboardBottom : 0
  )
  const marked = (
    <ScrollViewMarker style={markerStyle} scrollEdgeEffects={{ top: 'hard' }}>
      {scrollProps ? cloneElement(children, scrollProps) : children}
    </ScrollViewMarker>
  )
  return ScrollRegion ? (
    <ScrollRegion
      style={fill}
      {...(measured && {
        avoidTabAccessory: true,
        onViewportInset: (event: NativeSyntheticEvent<ViewportInset>) =>
          setInset(event.nativeEvent),
      })}
    >
      {marked}
    </ScrollRegion>
  ) : (
    marked
  )
}

// The secondary column can extend under the floating sidebar on iPadOS 26.
export function SystemSplitContent({ children }: { children: React.ReactElement }) {
  // UIKit reports physical insets. Fabric may convert those margins to start/end
  // in RTL. Resolve them in physical coordinates before laying out the content.
  return (
    <View style={physical}>
      <SafeAreaView edges={{ left: true, right: true }} style={physical}>
        {children}
      </SafeAreaView>
    </View>
  )
}
