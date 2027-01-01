import { Field } from 'thestralui'
import { MediaPicker } from 'thestralui/media-picker'

export const summary = 'Choose photos for a trip journal and review their thumbnails.'
export const variants =
  'Set kind to video for clips or omit it to accept both photos and videos.'
export const accessibility =
  'The field names the kind of media to choose. Each preview has a file name and a labelled remove action.'

export default function Example() {
  return (
    <Field name="photos" gap={8} width="100%" maxWidth={420}>
      <Field.Label>Trip photos</Field.Label>
      <Field.Description>
        Choose up to four photos, each up to 5 MB. Photos stay on your device.
      </Field.Description>
      <MediaPicker
        label="Trip photos"
        kind="image"
        multiple
        maxFiles={4}
        maxBytesPerFile={5_000_000}
      />
      <Field.Error />
    </Field>
  )
}
