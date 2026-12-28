import { Separator, Text, XStack, YStack } from 'thestralui'

export function SeparatorFixture() {
  return (
    <YStack width={240} gap="3">
      <Text>Section</Text>
      <Separator />
      <XStack gap="3" height={30}>
        <Text>A</Text>
        <Separator vertical />
        <Text>B</Text>
        <Separator vertical />
        <Text>C</Text>
      </XStack>
    </YStack>
  )
}
