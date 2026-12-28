import { lazy, Suspense, useState } from 'react'
import { Button, Text, View, YStack } from 'thestralui'

const ExtraSamples = lazy(async () => ({
  default: (await import('./ProgramBlockDeliveryLate')).ProgramBlockDeliveryLate,
}))

export function ProgramBlockDeliveryCase() {
  const [loaded, load] = useState(false)
  return (
    <YStack padding="3" gap="2">
      <Text
        testID="early-only"
        bg="white"
        color="rgb(70, 80, 90) hover:rgb(100, 110, 120)"
      >
        Initial sample
      </Text>
      <View
        testID="early-shared"
        height={48}
        width={48}
        backgroundColor="rgb(10, 20, 30) hover:rgb(40, 50, 60)"
      />
      <Button testID="load-late" onPress={() => load(true)}>
        Load second group
      </Button>
      {loaded && (
        <Suspense fallback={null}>
          <ExtraSamples />
        </Suspense>
      )}
    </YStack>
  )
}
