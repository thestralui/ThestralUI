import { View, XStack, YStack, ZStack } from 'thestralui'

export function StacksFixture() {
  return (
    <YStack gap="3">
      {[YStack, XStack, ZStack].map((Stack, i) => (
        <Stack key={i} width={120} height={60}>
          {[0, 1, 2].map((j) => (
            <View
              key={j}
              position={Stack === ZStack ? 'absolute' : undefined}
              top={Stack === ZStack ? j * 8 : undefined}
              left={Stack === ZStack ? j * 8 : undefined}
              width={20 + j * 8}
              height={16}
              bg={j === 1 ? 'color-8' : 'color-4'}
            />
          ))}
        </Stack>
      ))}
    </YStack>
  )
}
