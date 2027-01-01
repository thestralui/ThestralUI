import type { Edit, Value } from '../../control.types'
import type { CalendarBounds, CalendarStatus } from './calendar.types'
import type { DateRange } from './date-range-picker.model'
export type { CalendarBounds, WeekStart } from './calendar.types'
export type { DateRange } from './date-range-picker.model'

export type DateRangePickerProps = Edit &
  CalendarBounds &
  CalendarStatus &
  Value<DateRange | null> & {
    /** Include the action that clears both endpoints. Defaults to true. */
    clearable?: boolean
  }
