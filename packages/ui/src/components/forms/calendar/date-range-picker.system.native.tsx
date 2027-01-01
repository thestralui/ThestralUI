import { CalendarHost } from './calendar.system'
import { selectDay } from './date-range-picker.model'
import type { RangeEditorProps } from './date-range-picker.system'

export function RangeEditor({ draft, setDraft, ...props }: RangeEditorProps) {
  return (
    <CalendarHost
      {...props}
      testID={props.testID && props.testID + '-calendar'}
      value={draft.start}
      end={draft.end}
      onValueChange={(day) => setDraft(selectDay(draft, day))}
    />
  )
}
