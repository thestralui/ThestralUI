import { Field } from 'thestralui'
import { Stepper } from 'thestralui/stepper'

export const summary = 'Choose how many guests to include in a reservation.'
export const variants =
  'Set min and max to limit the quantity. Set step to change how much each press adds or removes.'
export const accessibility =
  'Give the quantity a label. On the web, use the arrow keys to adjust it or Home and End to jump to a limit.'

export default function Example() {
  return (
    <Field name="guests" gap={8}>
      <Field.Label>Guests</Field.Label>
      <Stepper label="Guests" min={1} max={12} defaultValue={2} />
      <Field.Description>Up to 12 guests per reservation.</Field.Description>
    </Field>
  )
}
