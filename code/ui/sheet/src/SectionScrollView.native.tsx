import { isAndroid } from '@thestralui/constants'
import { ScrollView } from '@thestralui/scroll-view'
import type { ComponentPropsWithRef, ComponentType } from 'react'
import type { ViewProps } from 'react-native'

let Viewport: ComponentType<ViewProps> | undefined
if (
  isAndroid &&
  (globalThis as any).expo?.modules?.ThestralMaterial?.sectionViewportAvailable
) {
  try {
    Viewport = require('expo-modules-core').requireNativeViewManager(
      'ThestralMaterial',
      'MaterialSectionViewport'
    )
  } catch {
    // Retain normal scrolling when the optional Material host is unavailable.
  }
}

export function SectionScrollView(props: ComponentPropsWithRef<typeof ScrollView>) {
  const pane = <ScrollView {...props} />
  if (!Viewport) return pane
  return (
    <Viewport
      accessible={false}
      collapsable={false}
      style={{ flex: 1, minHeight: 0, minWidth: 0 }}
    >
      {pane}
    </Viewport>
  )
}
