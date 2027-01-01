import {
  atNoon,
  limit,
  sameDay,
  validDate,
  type CalendarBounds,
} from '../date-picker/civil-day.model'
export type DateRange = { start: Date; end: Date }
export type RangeDraft = { start: Date | null; end: Date | null }

export function normalizeRange(input?: DateRange | null): DateRange | null {
  if (!input || !validDate(input.start) || !validDate(input.end)) return null
  const start = atNoon(input.start)
  const end = atNoon(input.end)
  return start <= end ? { start, end } : null
}
export function sameRange(a?: RangeDraft | null, b?: RangeDraft | null) {
  return sameDay(a?.start, b?.start) && sameDay(a?.end, b?.end)
}
export function available(draft: RangeDraft, range: CalendarBounds): draft is DateRange {
  const { start, end } = draft
  return (
    validDate(start) &&
    validDate(end) &&
    start <= end &&
    limit(start, range) === start &&
    limit(end, range) === end
  )
}
export function selectDay({ start, end }: RangeDraft, day: Date): RangeDraft {
  return !start || end || day < start ? { start: day, end: null } : { start, end: day }
}
