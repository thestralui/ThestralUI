import { nativeControlView } from '../../../styling/ports/native-controls'
import { isAndroid } from '../../../runtime/environment'
import { ScrollView } from '../../layout/scroll-view'
import type { ComponentPropsWithRef } from 'react'
import type { ViewProps } from '../../../styling/ports/native-host'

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
