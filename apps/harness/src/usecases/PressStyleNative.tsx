import { useState } from 'react'
import { styled, Text, View, XStack, YStack } from 'thestralui'

const PressSurface = styled(View, {
  width: 200,
  height: 100,
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'blue-600 press:red-600',
})
const QuickSurface = styled(PressSurface, { transition: 'quick' })

function PressSample({ animated }: { animated: boolean }) {
  const [events, update] = useState({ entered: 0, exited: 0, down: false })
  const prefix = animated ? 'animated' : 'simple'
  const Surface = animated ? QuickSurface : PressSurface
  return (
    <YStack gap="2">
      <Text>{animated ? 'Quick transition' : 'Immediate change'}</Text>
      <Surface
        testID={animated ? 'animated-color-test-pressable' : 'color-test-pressable'}
        onPressIn={() =>
          update((previous) => ({
            ...previous,
            entered: previous.entered + 1,
            down: true,
          }))
        }
        onPressOut={() =>
          update((previous) => ({
            ...previous,
            exited: previous.exited + 1,
            down: false,
          }))
        }
      >
        <Text color="white">Hold and release</Text>
      </Surface>
      <XStack gap="3">
        <Text testID={`${prefix}-press-in-count`}>In: {events.entered}</Text>
        <Text testID={`${prefix}-press-out-count`}>Out: {events.exited}</Text>
        <Text testID={`${prefix}-is-pressed`}>Pressed: {events.down ? 'YES' : 'NO'}</Text>
      </XStack>
    </YStack>
  )
}

export function PressStyleNative() {
  return (
    <YStack testID="press-style-native-root" padding="4" gap="4">
      <PressSample animated={false} />
      <PressSample animated />
    </YStack>
  )
}
