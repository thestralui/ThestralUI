import { nativeControlView } from '@thestralui/native'
import { isAndroid } from '@thestralui/constants'
import { ScrollView } from '@thestralui/scroll-view'
import type { ComponentPropsWithRef } from 'react'
import type { ViewProps } from 'react-native'

const Viewport = nativeControlView<ViewProps>('SectionScrollView')

export function SectionScrollView(props: ComponentPropsWithRef<typeof ScrollView>) {
  const pane = <ScrollView {...props} />
  if (!isAndroid) return pane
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
