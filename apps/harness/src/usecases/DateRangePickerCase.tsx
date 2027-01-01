import { DemoFrame } from '../families/DemoFrame'
import { DateRangePicker } from 'thestralui/date-range-picker'
import { DateRangePickerFixture } from '../families/DateRangePickerFixture'
export function DateRangePickerCase() {
  return (
    <DemoFrame maxWidth={480} gap={20}>
      <DateRangePickerFixture />
      <DateRangePicker
        label="الإقامة"
        testID="rtl"
        native={false}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        defaultValue={{ start: new Date(2024, 1, 28), end: new Date(2024, 1, 29) }}
      />
    </DemoFrame>
  )
}
