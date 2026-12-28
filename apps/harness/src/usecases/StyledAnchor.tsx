import { Anchor, YStack, styled } from 'thestralui'

const destination = 'https://github.com/roopism/thestralUI'
const StyleOnly = styled(Anchor, { color: 'red-800 dark:red-300' })
const WithTarget = styled(Anchor, { target: '_blank' })

export function StyledAnchor() {
  return (
    <YStack padding="4" gap="2" items="flex-start">
      <WithTarget href={destination} testID="test-anchor2" rel="noopener noreferrer">
        hi
      </WithTarget>
      <StyleOnly
        href={destination}
        target="_blank"
        testID="test-anchor"
        rel="noopener noreferrer"
      >
        hi
      </StyleOnly>
    </YStack>
  )
}
