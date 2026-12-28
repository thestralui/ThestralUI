import { Square, styled, YStack } from 'thestralui'

const Offset = styled(Square, {
  size: 100,
  x: '-100px max-sm:50px',
  bg: 'blue-600 max-sm:green-600',
})

export function TransformMediaQueryMerge() {
  return (
    <YStack padding="4" gap="4" items="center">
      <Offset testID="test1" />
      <Square
        testID="test3"
        x="-75px max-sm:75px"
        size={100}
        bg="red-600 max-sm:blue-600"
      />
    </YStack>
  )
}
