import { useState } from 'react'
import { Text, View, XStack, YStack, styled } from 'thestralui'

const PressSurface = styled(View, {
  alignItems: 'stretch',
  width: 76,
  height: 80,
  backgroundColor: 'gray-100',
})
const MovingSurface = styled(PressSurface, {
  transition: 'quick',
  opacity: 'press:0.95',
})
const Indicator = styled(View, {
  flex: 1,
  backgroundColor: 'blue-600 group-press:red-600',
})
const MovingIndicator = styled(Indicator, { transition: 'quick' })

const combinations = [
  ['pp-cp', PressSurface, Indicator],
  ['pa-cp', MovingSurface, Indicator],
  ['pp-ca', PressSurface, MovingIndicator],
  ['pa-ca', MovingSurface, MovingIndicator],
] as const

function PressSample({ sample }: { sample: (typeof combinations)[number] }) {
  const [id, Surface, Child] = sample
  const [starts, setStarts] = useState(0)
  const [ends, setEnds] = useState(0)
  const prefix = `cell-${id}`
  return (
    <YStack gap="1">
      <Surface
        group
        testID={`${prefix}-frame`}
        onPressIn={() => setStarts((count) => count + 1)}
        onPressOut={() => setEnds((count) => count + 1)}
      >
        <Child testID={`${prefix}-child`} />
      </Surface>
      <Text testID={`${prefix}-counts`} fontSize="1">
        {id} in:{starts} out:{ends}
      </Text>
    </YStack>
  )
}

export function GroupPressTransitionMatrix() {
  return (
    <YStack gap="2" testID="group-press-transition-matrix-root">
      <Text>Drag down from a square and release below the row.</Text>
      <XStack gap="1">
        {combinations.map((sample) => (
          <PressSample key={sample[0]} sample={sample} />
        ))}
      </XStack>
      <View testID="release-target" height={120} bg="gray-200" />
    </YStack>
  )
}
