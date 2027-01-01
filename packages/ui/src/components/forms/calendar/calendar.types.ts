import type { Edit, Value } from '../../control.types'
import type { CalendarBounds } from '../date-picker/civil-day.model'
export type { CalendarBounds, WeekStart } from '../date-picker/civil-day.model'
export type CalendarStatus = { loading?: boolean; error?: string; emptyText?: string }
export type CalendarProps = Edit & CalendarBounds & Value<Date | null> & CalendarStatus
