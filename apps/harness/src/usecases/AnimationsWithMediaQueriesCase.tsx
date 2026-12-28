import { type ReactNode } from 'react'
import { Square, Text, XStack, YStack } from 'thestralui'

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <YStack gap="2">
      <Text fontWeight="bold">{label}</Text>
      <XStack
        height={150}
        bg="color-3"
        position="relative"
        alignItems="center"
        justifyContent="center"
        overflow="hidden"
      >
        {children}
      </XStack>
    </YStack>
  )
}

export function AnimationsWithMediaQueriesCase() {
  return (
    <YStack p="4" gap="6" height="web:100vh">
      <Text fontSize="5" fontWeight="bold">
        Responsive motion
      </Text>
      <Text>
        Resize the window to compare the samples on either side of the small-screen
        breakpoint.
      </Text>
      <Frame label="Scale">
        <Square
          testID="test-scale"
          size={100}
          transition="quick"
          scale="1 max-sm:0.75"
          bg="blue-600 max-sm:green-600"
        />
      </Frame>
      <Frame label="Horizontal distance">
        <YStack
          position="absolute"
          left="50%"
          top={0}
          bottom={0}
          width={1}
          bg="red-600"
        />
        <Square
          testID="test-translate"
          size={100}
          transition="quick"
          x="10px max-sm:50px"
          bg="purple-600 max-sm:orange-600"
        />
      </Frame>
      <Frame label="Scale and horizontal distance">
        <XStack
          testID="test-combined"
          position="absolute"
          left="50%"
          top={30}
          scale="1 max-sm:0.75"
          x="-50% max-sm:-90%"
          transition="quick"
          bg="background"
          px="4"
          py="2"
          borderRadius="10"
          borderWidth={0.5}
        >
          <Text>Marker</Text>
        </XStack>
      </Frame>
    </YStack>
  )
}
