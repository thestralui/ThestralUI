import { DemoFrame } from '../families/DemoFrame'
import { Calendar } from 'thestralui/calendar'
import { CalendarFixture } from '../families/CalendarFixture'
export function CalendarCase() {
  return (
    <DemoFrame maxWidth={480} gap={20} padding={12}>
      <CalendarFixture />
      <Calendar
        label="الموعد"
        testID="rtl"
        native={false}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        defaultValue={new Date(2024, 11, 31)}
      />
    </DemoFrame>
  )
}
