import { isWeb } from 'thestralui/styling'
import { DatePicker } from 'thestralui/date-picker'
import { DatePickerFixture } from '../families/DatePickerFixture'
import { DemoFrame } from '../families/DemoFrame'

export function DatePickerCase() {
  return (
    <DemoFrame scrollTestID={isWeb ? undefined : 'choice-scroll'} maxWidth={480} gap={20}>
      <DatePickerFixture />
      <DatePicker
        native={false}
        label="Arrival"
        testID="arrival"
        presentation="inline"
        locale="en-GB"
        defaultValue={new Date(2024, 0, 31)}
      />
      <DatePicker
        native={false}
        label="Departure"
        testID="departure"
        presentation="wheels"
        mode="datetime"
        defaultValue={new Date(2024, 1, 29, 14, 30)}
      />
      <DatePicker
        native
        label="Return"
        testID="return"
        presentation="inline"
        defaultValue={new Date(2024, 1, 29)}
      />
      <DatePicker native label="Alarm" testID="alarm" presentation="wheels" mode="time" />
      <DatePicker
        native={false}
        label="الموعد"
        testID="rtl"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        presentation="inline"
        defaultValue={new Date(2024, 1, 29)}
      />
    </DemoFrame>
  )
}
