import { Field } from 'thestralui'
import { FilePicker } from 'thestralui/file-picker'

export const summary = 'Attach up to three PDF receipts to an expense report.'
export const variants =
  'Choose files or drop them into the same field. Making another selection replaces the whole list.'
export const accessibility =
  'The chooser works from the keyboard. Each remove action names the file it affects.'

export default function Example() {
  return (
    <Field name="receipts" gap={8} width="100%" maxWidth={420}>
      <Field.Label>Receipts</Field.Label>
      <Field.Description>
        Choose up to three PDFs, each up to 5 MB. Files stay on your device.
      </Field.Description>
      <FilePicker
        label="Receipts"
        multiple
        maxFiles={3}
        maxBytesPerFile={5_000_000}
        accept={['application/pdf']}
      />
      <Field.Error />
    </Field>
  )
}
