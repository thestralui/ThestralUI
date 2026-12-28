import { useState, type MouseEvent } from 'react'
import { Circle, View, XStack } from 'thestralui'

const step = 60
export function LogoDotInterruptCase() {
  const [offset, setOffset] = useState(0)
  function point(event: MouseEvent<HTMLElement>) {
    const localX = event.clientX - event.currentTarget.getBoundingClientRect().left
    setOffset(step * Math.max(0, Math.min(6, Math.floor(localX / step))))
  }
  return (
    <View padding="8">
      <XStack
        data-testid="logo-strip"
        width={7 * step}
        height={80}
        bg="color-3"
        position="relative"
        onMouseMove={point}
      >
        <Circle
          data-testid="logo-dot"
          position="absolute"
          left={20}
          top={30}
          size={16}
          transition="medium"
          bg="color-11"
          x={offset}
        />
      </XStack>
    </View>
  )
}
