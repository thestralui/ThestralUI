import { Field, YStack } from 'thestralui'
import { Rating } from 'thestralui/rating'

export function RatingFixture() {
  return (
    <YStack gap={16}>
      <Field name="service" gap={4} validationMode="onChange">
        <Field.Label>Service</Field.Label>
        <Rating
          testID="rating-drawn"
          label="Service"
          native={false}
          step={0.5}
          defaultValue={3.5}
          clearable
          required
        />
        <Field.Error />
      </Field>
      <Field name="delivery" gap={4}>
        <Field.Label>Delivery</Field.Label>
        <Rating
          testID="rating-system"
          label="Delivery"
          native
          step={0.5}
          defaultValue={4}
        />
      </Field>
    </YStack>
  )
}
