import { Field, YStack } from 'thestralui'
import { Calendar } from 'thestralui/calendar'

export function CalendarFixture() {
  return (
    <YStack gap={20}>
      <Field name="arrival" gap={8}>
        <Field.Label>Arrival</Field.Label>
        <Calendar
          testID="arrival"
          label="Arrival"
          native={false}
          locale="en-US"
          defaultValue={new Date(2024, 1, 28)}
        />
      </Field>
      <Calendar label="Departure" testID="departure" native />
    </YStack>
  )
}
