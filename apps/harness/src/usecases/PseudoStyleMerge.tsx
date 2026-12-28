import { styled, Text, YStack } from 'thestralui'

const HoverSurface = styled(YStack, { backgroundColor: 'yellow hover:red' })

export function PseudoStyleMerge() {
  return (
    <YStack padding="4" items="flex-start">
      <HoverSurface
        testID="hover-merge"
        width={100}
        height={100}
        transition="quick"
        scale="hover:2"
      >
        <Text color="black">Hover sample</Text>
      </HoverSurface>
    </YStack>
  )
}
