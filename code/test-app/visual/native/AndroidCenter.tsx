import { useState } from 'react'
import { PixelRatio, Platform, View } from 'react-native'

// Android FrameLayout centers a child with integer division. Yoga rounds
// half pixels up instead. Preserve the native origin for odd-pixel widths.
export function AndroidCenter({
  children,
  horizontal = true,
  vertical = false,
}: {
  children: React.ReactNode
  horizontal?: boolean
  vertical?: boolean
}) {
  const [shift, setShift] = useState({ translateX: 0, translateY: 0 })
  if (Platform.OS !== 'android') return children
  return (
    <View
      collapsable={false}
      onLayout={({ nativeEvent }) => {
        const floorOffset = (size: number) =>
          -(PixelRatio.getPixelSizeForLayoutSize(size) % 2) / PixelRatio.get()
        setShift({
          translateX: horizontal ? floorOffset(nativeEvent.layout.width) : 0,
          translateY: vertical ? floorOffset(nativeEvent.layout.height) : 0,
        })
      }}
      style={{
        alignItems: 'center',
        transform: [{ translateX: shift.translateX }, { translateY: shift.translateY }],
      }}
    >
      {children}
    </View>
  )
}
