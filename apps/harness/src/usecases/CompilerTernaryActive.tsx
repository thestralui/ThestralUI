import { useReducer } from 'react'
import { Text, YStack } from 'thestralui'
import { Button } from '../components/Button'

export function CompilerTernaryActive() {
  const [active, toggle] = useReducer((value: boolean) => !value, false)
  return (
    <YStack testID="compiler-ternary-active-root" gap="3" p="4" flex={1} bg="background">
      <Text testID="active-state-label">Active: {active ? 'YES' : 'NO'}</Text>
      <Button testID="toggle-active" size="sm" onPress={toggle}>
        Change state
      </Button>
      <YStack
        testID="opt-color-box"
        height={60}
        items="center"
        justify="center"
        backgroundColor={`${active ? 'color-11' : 'color-10'}`}
      >
        <Text
          testID="active-text"
          fontSize="3"
          color={`${active ? 'color-11' : 'color-10'}`}
          fontWeight={active ? '700' : '400'}
        >
          State sample
        </Text>
      </YStack>
      <YStack
        disableOptimization
        testID="noopt-color-box"
        height={60}
        items="center"
        justify="center"
        backgroundColor={`${active ? 'color-11' : 'color-10'}`}
      >
        <Text
          disableOptimization
          testID="active-text-noopt"
          fontSize="3"
          color={`${active ? 'color-11' : 'color-10'}`}
          fontWeight={active ? '700' : '400'}
        >
          State sample
        </Text>
      </YStack>
    </YStack>
  )
}
