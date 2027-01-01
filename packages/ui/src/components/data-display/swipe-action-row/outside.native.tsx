import { useRef, useState, type ReactElement, type RefObject } from 'react'
import { PortalItem } from '../../../behaviors/layering/portal/PortalItem'
import { View } from '../../../styling/types/native-view'

type Bounds = { top: number; left: number; width: number; height: number }

// A nonmodal host leaves the original row and its accessibility tree in place.
// Keep the row itself out of the hit area so its action receives a normal tap.
export function RowOutside({
  row,
  dismiss,
}: {
  row: RefObject<View | null>
  dismiss(): void
}): ReactElement | null {
  const host = useRef<View>(null)
  const [bounds, setBounds] = useState<Bounds>()
  function measure() {
    const node = row.current
    if (!node) return
    const measureRow = (x: number, y: number) => {
      node.measureInWindow((left, top, width, height) => {
        if (row.current !== node || !host.current) return
        setBounds({ top: top - y, left: left - x, width, height })
      })
    }
    // A linked portal draws in the window but measures at its source in the row.
    if (PortalItem.getPlacement?.() === 'linked') measureRow(0, 0)
    else host.current?.measureInWindow(measureRow)
  }
  return (
    <PortalItem>
      <View
        ref={host}
        onLayout={measure}
        position="absolute"
        inset={0}
        direction="ltr"
        pointerEvents="box-none"
        aria-hidden
        collapsable={false}
      >
        {bounds && (
          <>
            <View
              position="absolute"
              insetInline={0}
              top={0}
              height={Math.max(0, bounds.top)}
              onTouchStart={dismiss}
            />
            <View
              position="absolute"
              insetInline={0}
              top={bounds.top + bounds.height}
              bottom={0}
              onTouchStart={dismiss}
            />
            <View
              position="absolute"
              top={bounds.top}
              height={bounds.height}
              insetInlineStart={0}
              width={Math.max(0, bounds.left)}
              onTouchStart={dismiss}
            />
            <View
              position="absolute"
              top={bounds.top}
              height={bounds.height}
              insetInlineStart={bounds.left + bounds.width}
              insetInlineEnd={0}
              onTouchStart={dismiss}
            />
          </>
        )}
      </View>
    </PortalItem>
  )
}
