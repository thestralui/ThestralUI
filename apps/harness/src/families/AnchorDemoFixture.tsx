import { Anchor, Text, YStack } from 'thestralui'

export function AnchorDemoFixture() {
  return (
    <YStack p="4" gap="2" maxWidth={360}>
      <Text>Looking for an example to build on?</Text>
      <Anchor
        href="https://github.com/roopism/thestralUI"
        target="_blank"
        rel="noopener noreferrer"
        color="blue-800 dark:blue-200"
      >
        Browse ThestralUI on GitHub
      </Anchor>
    </YStack>
  )
}
