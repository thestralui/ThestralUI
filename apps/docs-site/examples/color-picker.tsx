import { useState } from 'react'
import { Field } from 'thestralui'
import { ColorPicker } from 'thestralui/color-picker'

export const summary =
  'Choose a solid accent color by typing a hex code or moving the red, green and blue sliders.'
export const variants =
  'Set native to use the browser or phone color chooser. The shared editor previews changes before you apply them.'
export const accessibility =
  'The current hex code is visible beside the swatch. Each slider has its own name and numeric value.'

export default function Example() {
  const [color, setColor] = useState('#175f82')
  return (
    <Field name="accent" gap={8}>
      <Field.Label>Accent color</Field.Label>
      <ColorPicker label="Accent color" value={color} onValueChange={setColor} />
      <Field.Description>Use six hexadecimal digits after the #.</Field.Description>
    </Field>
  )
}
