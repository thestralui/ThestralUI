import { YStack } from 'thestralui'
import { Input, TextArea } from 'thestralui/unstyled'

export function InputTextShorthand() {
  return (
    <YStack gap="2" padding="3">
      <TextArea
        text="center"
        testID="textarea-text-shorthand"
        aria-label="Centered notes"
        defaultValue="Multiline"
        rows={2}
      />
      <Input
        textAlign="right"
        testID="input-textalign-longhand"
        aria-label="Right aligned field"
        defaultValue="Right edge"
      />
      <Input
        text="center"
        testID="input-text-shorthand"
        aria-label="Centered field"
        defaultValue="Center"
      />
    </YStack>
  )
}
