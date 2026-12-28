import { Input, TextArea, YStack } from 'thestralui'

export function InputsFixture() {
  return (
    <YStack gap="3">
      <Input aria-label="Title" />
      <TextArea aria-label="Description" placeholder="Record details" width={240} />
    </YStack>
  )
}
