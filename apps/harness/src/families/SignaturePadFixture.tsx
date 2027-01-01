import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { SignaturePad, type Signature } from 'thestralui/signature-pad'

export function SignaturePadFixture() {
  const [value, setValue] = useState<Signature | null>(null)
  const [edits, setEdits] = useState(0)
  return (
    <YStack gap={8}>
      <Field gap={6} name="recipient" validationMode="onBlur">
        <Field.Label>Recipient</Field.Label>
        <SignaturePad
          testID="sign-drawn"
          label="Recipient"
          height={124}
          native={false}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            setEdits((count) => count + 1)
          }}
        />
        <Field.Description>Draw inside the box or type your name.</Field.Description>
        <Field.Error />
      </Field>
      <Text testID="sign-result">
        {value?.kind === 'typed' ? value.name : value?.kind === 'ink' ? 'Drawn' : 'Empty'}
      </Text>
      <Text testID="sign-edits">{'Changes ' + edits}</Text>
    </YStack>
  )
}
