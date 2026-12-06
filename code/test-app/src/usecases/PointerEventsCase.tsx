import { useReducer, useRef } from 'react'
import { Square, Text, View, XStack, YStack } from 'thestralui'

const labels = {
  down: 'Down',
  up: 'Up',
  enter: 'Enter',
  leave: 'Leave',
  move: 'Move',
  cancel: 'Cancel',
  'drag-leave': 'DragLeave',
  'capture-move': 'CapMove',
  'capture-outside': 'CapOutside',
  'box-none-parent': 'BoxNoneParent',
  'box-none-child': 'BoxNoneChild',
  'box-none-behind': 'BoxNoneBehind',
} as const

const targetSize = 120

export function PointerEventsCase() {
  const pointerDown = useRef(false)
  const captureStartX = useRef(0)
  const [counts, add] = useReducer(
    (
      previous: Partial<Record<keyof typeof labels, number>>,
      key: keyof typeof labels
    ) => ({ ...previous, [key]: (previous[key] ?? 0) + 1 }),
    {}
  )
  return (
    <YStack testID="pointer-events-root" padding="4" gap="4">
      <Square
        size={targetSize}
        bg="blue-500"
        testID="pointer-target"
        onPointerDown={() => {
          pointerDown.current = true
          add('down')
        }}
        onPointerUp={() => {
          pointerDown.current = false
          add('up')
        }}
        onPointerMove={() => add('move')}
        onPointerCancel={() => {
          pointerDown.current = false
          add('cancel')
        }}
        onPointerEnter={() => add('enter')}
        onPointerLeave={() => {
          add('leave')
          if (pointerDown.current) add('drag-leave')
        }}
      />
      <Square
        size={targetSize}
        bg="green-500"
        testID="capture-target"
        onPointerDown={(e) => {
          captureStartX.current = e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          add('capture-move')
          // Moving farther than the entire square proves this event was delivered outside it.
          if (e.clientX - captureStartX.current > targetSize) add('capture-outside')
        }}
      />
      <View position="relative" width={300} height={200}>
        <Square
          testID="box-none-behind"
          aria-label="Activate background square"
          position="absolute"
          left={20}
          top={20}
          size={100}
          bg="red-500"
          onPress={() => add('box-none-behind')}
        />
        <XStack
          position="absolute"
          width={200}
          height={150}
          left={0}
          top={0}
          opacity={0.5}
          bg="purple-500"
          testID="box-none-parent"
          role="presentation"
          pointerEvents="box-none"
          onPress={() => add('box-none-parent')}
        >
          <Square
            size={60}
            bg="green-500"
            testID="box-none-child"
            aria-label="Activate foreground square"
            onPress={() => add('box-none-child')}
          />
        </XStack>
      </View>
      {Object.entries(labels).map(([key, label]) => (
        <Text
          key={key}
          testID={`${key}-count`}
        >{`${label}: ${counts[key as keyof typeof labels] ?? 0}`}</Text>
      ))}
    </YStack>
  )
}
