import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { DateRangePicker, type DateRange } from 'thestralui/date-range-picker'

export function DateRangePickerFixture() {
  const [stay, setStay] = useState<DateRange | null>(() => ({
    start: new Date(2024, 11, 16),
    end: new Date(2024, 11, 20),
  }))
  return (
    <YStack gap={20}>
      <Field name="stay" gap={8}>
        <Field.Label>Stay</Field.Label>
        <DateRangePicker
          label="Stay"
          testID="stay"
          locale="en-US"
          native={false}
          value={stay}
          onValueChange={setStay}
        />
        <Text testID="stay-days" direction="ltr" alignSelf="flex-start">
          {stay ? stay.start.getDate() + ' – ' + stay.end.getDate() : 'Empty'}
        </Text>
      </Field>
      <DateRangePicker
        label="Trip"
        native
        testID="trip"
        minimumDate={new Date(2024, 11, 1)}
        maximumDate={new Date(2025, 1, 28)}
      />
    </YStack>
  )
}
