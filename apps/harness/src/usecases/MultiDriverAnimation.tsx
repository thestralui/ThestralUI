import { useReducer } from 'react'
import { Button, Square, View, XStack, YStack } from 'thestralui'

export function MultiDriverAnimation() {
  const [on, toggle] = useReducer((v) => !v, false)
  const alpha = on ? 1 : 0.3
  return (
    <YStack gap="3" padding="3" alignItems="flex-start">
      <Button testID="toggle-multi" onPress={toggle}>
        Switch samples
      </Button>
      <XStack gap="4">
        <Square
          size={80}
          transition="200ms"
          opacity={alpha}
          bg={on ? 'blue-600' : 'red-600'}
          testID="driver-default"
          animatedBy="default"
        />
        <Square
          size={80}
          transition="200ms"
          opacity={alpha}
          bg={on ? 'green-600' : 'purple-600'}
          testID="driver-css"
          animatedBy="css"
        />
        <Square
          size={80}
          transition="200ms"
          opacity={alpha}
          bg={on ? 'orange-600' : 'pink-600'}
          testID="driver-none"
        />
      </XStack>
      <XStack gap="4">
        <View testID="group-motion" group="motionGroup" padding="4" bg="gray-200">
          <Square
            testID="group-motion-child"
            size={60}
            bg="blue-600"
            scale="group-hover/motionGroup:1.1"
            opacity="0.5 group-hover/motionGroup:1"
            transition="500ms group-hover/motionGroup:100ms"
          />
        </View>
        <View
          testID="group-css"
          group="cssGroup"
          animatedBy="css"
          padding="4"
          bg="gray-200"
        >
          <Square
            testID="group-css-child"
            animatedBy="css"
            size={60}
            bg="green-600"
            scale="group-hover/cssGroup:1.1"
            opacity="0.5 group-hover/cssGroup:1"
            transition="500ms group-hover/cssGroup:100ms"
          />
        </View>
      </XStack>
    </YStack>
  )
}
