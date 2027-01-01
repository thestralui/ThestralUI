import type { Edit, Value } from '../../control.types'
import type { CalendarBounds } from './civil-day.model'
import type { DateMode } from './date-picker.model'
export type { WeekStart } from './civil-day.model'

export type DatePickerProps = Edit &
  Value<Date> &
  CalendarBounds & {
    /** Local calendar date by default. Time edits have minute precision. */
    mode?: DateMode
    /** Compact opens an editor. Inline and wheels accept edits immediately. */
    presentation?: 'compact' | 'inline' | 'wheels'
  }
