import { useRef } from 'react'
import { View, type GestureReponderEvent } from '@thestralui/core'
import { DrawnPageIndicator } from './DrawnPageIndicator'
import { pageRange, type PageIndicatorProps } from './pageIndicatorModel'

export function TouchPageIndicator(props: PageIndicatorProps) {
  const { start, visible, index } = pageRange(props.count, props.page)
  const width = useRef(0)
  const drag = useRef({ start, last: index })
  function select(event: GestureReponderEvent) {
    const offset = event.nativeEvent.locationX - (width.current - visible * 16) / 2
    const cell = Math.max(0, Math.min(visible - 1, Math.floor(offset / 16)))
    const page =
      drag.current.start + (props.direction === 'rtl' ? visible - 1 - cell : cell)
    if (page !== drag.current.last) {
      drag.current.last = page
      props.onPageChange(page)
    }
  }
  return (
    <View
      collapsable={false}
      onLayout={({ nativeEvent }) => {
        width.current = nativeEvent.layout.width
      }}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        drag.current = { start, last: index }
        select(event)
      }}
      onResponderMove={select}
    >
      <View pointerEvents="none">
        <DrawnPageIndicator {...props} />
      </View>
    </View>
  )
}
