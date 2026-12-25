import { getNativeCapabilities } from '@thestralui/web'
import { cloneElement, useState, type ComponentProps } from 'react'
import { type NativeSyntheticEvent, type ScrollViewProps } from 'react-native'
import { navigationHost } from './nativeNavigationHost'
import { View } from './navigationPrimitives'
import type { TabHosts } from './tabHosts'
import { scrollViewportForOverlay } from './navigationScroll'

// Optional screen hosts can initialize native modules on import. Resolve
// the package only when a mounted tab actually requests its platform view.
function screenHosts() {
  return require('react-native-screens/experimental') as typeof import('react-native-screens/experimental')
}

export function getTabHosts(): TabHosts | undefined {
  if (getNativeCapabilities().platform === 'ios') {
    return {
      split: screenHosts().Split,
      bottomAccessory: getNativeCapabilities().liquidGlassActive,
    }
  }
}

const ScrollRegion = navigationHost<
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
  children: React.ReactElement<ScrollViewProps>
  avoidTabAccessory?: boolean
  minimumBottomInset?: number
}) {
  const [inset, setInset] = useState<ViewportInset>({ bottom: 0 })
  const measured = !!ScrollRegion && (avoidTabAccessory || minimumBottomInset > 0)
  const overlay = Math.max(minimumBottomInset, measured ? inset.bottom : 0)
  const { markerStyle, scrollProps } = scrollViewportForOverlay(
    children.props,
    overlay,
    inset.automaticBottom,
    measured ? inset.keyboardBottom : 0
  )
  const { ScrollViewMarker } = screenHosts()
  const marked = (
    <ScrollViewMarker style={markerStyle}>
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
  const { SafeAreaView } = screenHosts()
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
