import { Field } from 'thestralui'
import { Rating } from 'thestralui/rating'

export const summary = 'Rate a delivery in half stars, or clear the score to start again.'
export const variants =
  'Choose up to ten stars with max. Omit step to offer whole stars, or use readOnly to show a saved review.'
export const accessibility =
  'The track announces the score and its maximum. Use arrow keys or the screen reader’s adjustment actions to change the score.'

export default function Example() {
  return (
    <Field name="delivery" gap={8} validationMode="onChange">
      <Field.Label>How was your delivery?</Field.Label>
      <Rating
        label="How was your delivery?"
        step={0.5}
        defaultValue={4.5}
        clearable
        required
      />
      <Field.Description>
        Choose at least half a star to leave a review.
      </Field.Description>
      <Field.Error />
    </Field>
  )
}
