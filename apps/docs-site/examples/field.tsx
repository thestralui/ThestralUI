import { Field } from 'thestralui'
import { BoundInput } from 'thestralui/bound-input'

export const summary =
  'Connect a labeled route input with its description and validation message.'
export const variants =
  'Use validationMode to validate on change, blur or submit. Field.Error shows the validation result.'
export const accessibility =
  'Field.Label names the input and Field.Description supplies the hint. An error should tell the reader how to fix the value.'

export default function Example() {
  return (
    <Field
      name="waypoint"
      validationMode="onBlur"
      validate={(value) =>
        String(value ?? '').trim().length >= 3 ? null : 'Enter at least three characters.'
      }
      gap={6}
    >
      <Field.Label>Waypoint name</Field.Label>
      <BoundInput required />
      <Field.Description>Use the name printed on the trail marker.</Field.Description>
      <Field.Error />
    </Field>
  )
}
