import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { cloneElement, useContext, useState, type ComponentProps } from 'react'
import {
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from '../../../styling/ports/native-host'
import { navigationHost } from '../navigation-stack/native-navigation-host'
import { View } from '../navigation-stack/navigation-primitives'
import { NavigationScreens } from '../navigation-stack/navigation-layout'
import { scrollViewportForOverlay } from '../navigation-stack/navigation-scroll'

export function getTabHosts(screens?: React.ContextType<typeof NavigationScreens>) {
  if (getNativeCapabilities().platform === 'ios') {
    return {
      split: screens?.().Split,
      bottomAccessory: getNativeCapabilities().liquidGlassActive,
    }
  }
}

const getScrollRegion = navigationHost<
  ComponentProps<typeof View> & {
    avoidTabAccessory?: boolean
    onViewportInset?: (event: NativeSyntheticEvent<ViewportInset>) => void
  }
>('NavigationTabs', 'ios')
type ViewportInset = { bottom: number; automaticBottom?: number; keyboardBottom?: number }
const fill = { flex: 1 }
const physical = { flex: 1, direction: 'ltr' } as const
export function SystemScrollContent({
  children,
  avoidTabAccessory,
  minimumBottomInset = 0,
}: {
  children: React.ReactElement
  avoidTabAccessory?: boolean
  minimumBottomInset?: number
}) {
  const [inset, setInset] = useState<ViewportInset>({ bottom: 0 })
  const ScrollRegion = getScrollRegion()
  const measured = !!ScrollRegion && (avoidTabAccessory || minimumBottomInset > 0)
  const overlay = Math.max(minimumBottomInset, measured ? inset.bottom : 0)
  const { markerStyle, scrollProps } = scrollViewportForOverlay(
    children.props as ScrollViewProps,
    overlay,
    inset.automaticBottom,
    measured ? inset.keyboardBottom : 0
  )
  const screens = useContext(NavigationScreens)
  if (!screens) throw new Error('NavigationScreenProvider must wrap the scroll content.')
  const { ScrollViewMarker } = screens()
  const marked = (
    <ScrollViewMarker style={markerStyle}>
      {scrollProps
        ? cloneElement(children as React.ReactElement<ScrollViewProps>, scrollProps)
        : children}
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
  const screens = useContext(NavigationScreens)
  if (!screens) throw new Error('NavigationScreenProvider must wrap the split content.')
  const { SafeAreaView } = screens()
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
