import { Input, Text, YStack } from 'thestralui'

export function PlaceholderTextColor() {
  return (
    <YStack gap="2" padding="3">
      <Text>Default</Text>
      <Input aria-label="Default placeholder" placeholder="Untinted entry" />
      <Text>Neutral</Text>
      <Input
        aria-label="Neutral placeholder"
        placeholder="Neutral entry"
        placeholderTextColor="color-10"
      />
      <Text>Primary</Text>
      <Input
        aria-label="Blue placeholder"
        placeholder="Blue entry"
        placeholderTextColor="blue-600"
      />
      <Text>Success</Text>
      <Input
        aria-label="Green placeholder"
        placeholder="Green entry"
        placeholderTextColor="green-600"
      />
      <Text>Error</Text>
      <Input
        aria-label="Red placeholder"
        placeholder="Red entry"
        placeholderTextColor="red-600"
      />
    </YStack>
  )
}
