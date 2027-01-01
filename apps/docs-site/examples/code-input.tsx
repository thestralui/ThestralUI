import { useState } from 'react'
import { Field } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'

export const summary =
  'Enter a six-digit sign-in code, or paste it with spaces or hyphens.'
export const variants =
  'Set length to match your codes. Use alphabet="alphanumeric" for recovery codes or masked for a private PIN.'
export const accessibility =
  'One label and one tab stop cover the entire code. The editor announces how many characters you have entered.'

export default function Example() {
  const [ready, setReady] = useState(false)
  return (
    <Field
      name="otp"
      gap={8}
      validationMode="onBlur"
      validate={(value) =>
        String(value ?? '').length === 6 ? null : 'Enter all six digits.'
      }
    >
      <Field.Label>Verification code</Field.Label>
      <CodeInput
        label="Verification code"
        required
        onValueChange={(code) => setReady(code.length === 6)}
      />
      <Field.Description>
        {ready ? 'Ready to verify.' : 'Use the six digits from your message.'}
      </Field.Description>
      <Field.Error />
    </Field>
  )
}
