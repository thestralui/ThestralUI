import { Field, YStack } from 'thestralui'
import { Stepper } from 'thestralui/stepper'

export function StepperFixture() {
  return (
    <YStack gap={20}>
      <Field name="guests" gap={8}>
        <Field.Label>Guests</Field.Label>
        <Stepper
          label="Guests"
          min={1}
          max={12}
          defaultValue={2}
          testID="guests"
          native={false}
        />
      </Field>
      <Field name="bags" gap={8}>
        <Field.Label>Checked bags</Field.Label>
        <Stepper native label="Checked bags" max={4} testID="bags" />
      </Field>
    </YStack>
  )
}
