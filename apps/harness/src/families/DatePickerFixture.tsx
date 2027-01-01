import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { DatePicker } from 'thestralui/date-picker'
import { DatePicker as DrawnDatePicker } from 'thestralui/date-picker/same-style'

export function DatePickerFixture() {
  const [visit, setVisit] = useState(() => new Date(2024, 1, 28, 9, 30))
  return (
    <YStack gap={16}>
      <Field name="visit" gap={8}>
        <Field.Label>Visit</Field.Label>
        <DrawnDatePicker
          testID="visit"
          label="Visit"
          value={visit}
          onValueChange={setVisit}
          locale="en-US"
        />
        <Text testID="visit-day">{String(visit.getDate())}</Text>
      </Field>
      <Field name="meeting" gap={8}>
        <Field.Label>Meeting</Field.Label>
        <DatePicker
          native
          label="Meeting"
          testID="meeting"
          mode="datetime"
          defaultValue={new Date(2024, 1, 28, 9, 30)}
        />
      </Field>
    </YStack>
  )
}
