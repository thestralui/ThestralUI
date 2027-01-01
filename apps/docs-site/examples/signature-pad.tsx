import { useState } from 'react'
import { Field } from 'thestralui'
import { SignaturePad, type Signature } from 'thestralui/signature-pad'

export const summary = 'Draw a signature or type the recipient’s name.'
export const variants =
  'Use height to fit a receipt or readOnly to show an accepted signature.'
export const accessibility =
  'Type instead opens a keyboard editor. Undo removes one stroke, and Clear removes the whole signature.'

export default function Example() {
  const [value, setValue] = useState<Signature | null>(null)
  return (
    <Field name="recipient" gap={8}>
      <Field.Label>Recipient</Field.Label>
      <SignaturePad label="Recipient" value={value} onValueChange={setValue} required />
      <Field.Description>
        {value?.kind === 'typed'
          ? 'You entered a name.'
          : 'Use a finger, pen or mouse, or type your name.'}
      </Field.Description>
      <Field.Error />
    </Field>
  )
}
