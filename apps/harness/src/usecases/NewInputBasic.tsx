import { YStack } from 'thestralui'
import { Input, TextArea } from 'thestralui/unstyled'

export function NewInputBasic() {
  return (
    <YStack padding="3" gap="2">
      <Input testID="basic-input" aria-label="Name" placeholder="Basic input" />
      <TextArea testID="basic-textarea" aria-label="Notes" placeholder="Basic textarea" />
      <Input type="email" testID="email-input" aria-label="Email" />
      <Input type="number" testID="number-input" aria-label="Quantity" />
      <Input type="password" testID="password-input" aria-label="Password" />
      <Input
        value="Read only value"
        readOnly
        testID="readonly-input"
        aria-label="Reference"
      />
      <Input disabled testID="disabled-input" aria-label="Unavailable field" />
      <TextArea disabled testID="disabled-textarea" aria-label="Unavailable notes" />
    </YStack>
  )
}
