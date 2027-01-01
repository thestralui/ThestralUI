import { YStack } from 'thestralui'
import { DateRangePicker } from 'thestralui/date-range-picker'
import { DateRangePickerFixture } from '../families/DateRangePickerFixture'
export function DateRangePickerCase() {
  return (
    <YStack width="100%" maxWidth={480} padding={16} gap={20}>
      <DateRangePickerFixture />
      <DateRangePicker
        label="الإقامة"
        testID="rtl"
        native={false}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        defaultValue={{ start: new Date(2024, 1, 28), end: new Date(2024, 1, 29) }}
      />
    </YStack>
  )
}
