import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'

export function CodeInputFixture() {
  const [completions, setCompletions] = useState(0)
  return (
    <YStack gap={20}>
      <Field
        gap={8}
        name="otp"
        validationMode="onBlur"
        validate={(code) => (String(code).length === 6 ? null : 'Enter all six digits.')}
      >
        <Field.Label>Verification code</Field.Label>
        <CodeInput
          testID="code-drawn"
          native={false}
          label="Verification code"
          required
          onComplete={() => setCompletions((count) => count + 1)}
        />
        <Field.Description>Use the six digits from your message.</Field.Description>
        <Field.Error />
      </Field>
      <Field gap={8} name="recovery">
        <Field.Label>Recovery code</Field.Label>
        <CodeInput
          testID="code-system"
          native
          alphabet="alphanumeric"
          label="Recovery code"
          defaultValue="B7"
        />
      </Field>
      <Text testID="code-completions">{`Completed entries: ${completions}`}</Text>
    </YStack>
  )
}
