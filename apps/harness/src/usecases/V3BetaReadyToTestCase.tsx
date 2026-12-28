import { View as UtilityView } from '@thestralui/tailwind'
import { useReducer } from 'react'
import { Button, View, XStack, YStack } from 'thestralui'

export function V3BetaReadyToTestCase() {
  const [expanded, toggle] = useReducer((previous: boolean) => !previous, false)
  return (
    <YStack p="4" gap="4" width="100%" height="100%" overflow="auto">
      <XStack gap="4" flexWrap="wrap">
        <View
          data-testid="v3-flat-value"
          width={180}
          height={96}
          rounded="12"
          bg="red hover:blue"
          p="4 sm:6"
        />
        <View
          data-testid="v3-flat-merge"
          width={180}
          height={96}
          rounded="12"
          backgroundColor="red hover:blue"
          bg="green"
        />
        <UtilityView
          testID="v3-tailwind-value"
          className="h-[96px] w-[160px] md:w-[240px] p-4 rounded-[12px] bg-[red] hover:bg-[blue] opacity-50 hover:opacity-100"
        />
      </XStack>
      <YStack gap="2">
        <Button testID="v3-transition-toggle" onPress={toggle}>
          Change tile dimensions
        </Button>
        <View
          data-testid="v3-transition-value"
          height={96}
          width={expanded ? 320 : 160}
          borderRadius={expanded ? 48 : 8}
          bg={expanded ? 'green' : 'red'}
          p={expanded ? '6' : '2'}
          transition="bg 300ms ease, p 300ms ease, width 300ms ease, rounded 300ms ease"
        />
      </YStack>
    </YStack>
  )
}
