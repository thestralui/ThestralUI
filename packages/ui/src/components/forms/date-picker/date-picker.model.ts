import {
  atNoon,
  dayKey,
  limit,
  pad,
  parseDay,
  sameDay,
  validDate,
  type CalendarBounds,
} from './civil-day.model'

export type DateMode = 'date' | 'time' | 'datetime'
export function sameInstant(a: Date, b: Date) {
  return +a === +b
}
export function minuteNow() {
  const now = new Date()
  return new Date(+now - now.getSeconds() * 1000 - now.getMilliseconds())
}

// Set all local fields on a fresh noon. Date chooses the earlier overlap.
// Comparing the round trip distinguishes a skipped hour from a valid edit.
export function editLocal(
  current: Date,
  range: CalendarBounds,
  day: Date,
  time?: [number, number]
) {
  const [hour, minute] = time ?? [current.getHours(), current.getMinutes()]
  if (
    sameDay(day, current) &&
    hour === current.getHours() &&
    minute === current.getMinutes() &&
    !time
  )
    return limit(current, range)
  const result = atNoon(day)
  result.setHours(
    hour,
    minute,
    time ? 0 : current.getSeconds(),
    time ? 0 : current.getMilliseconds()
  )
  if (
    !validDate(result) ||
    !sameDay(day, result) ||
    result.getHours() !== hour ||
    result.getMinutes() !== minute
  )
    return null
  return limit(result, range)
}

// System pickers report a whole instant, even when the user edited just one
// field. Preserve hidden fields and an unchanged overlap on the owner's date.
export function editNativeDate(
  current: Date,
  picked: Date,
  mode: DateMode,
  range: CalendarBounds
) {
  if (!validDate(picked)) return null
  const hour = picked.getHours()
  const minute = picked.getMinutes()
  const timeChanged =
    mode !== 'date' && (hour !== current.getHours() || minute !== current.getMinutes())
  return editLocal(
    current,
    range,
    mode === 'time' ? current : picked,
    timeChanged ? [hour, minute] : undefined
  )
}

export function fieldText(date: Date, mode: DateMode) {
  const time = pad(date.getHours()) + ':' + pad(date.getMinutes())
  return mode === 'time'
    ? time
    : mode === 'date'
      ? dayKey(date)
      : dayKey(date) + 'T' + time
}
export function editField(
  text: string,
  current: Date,
  mode: DateMode,
  range: CalendarBounds
) {
  const day = mode === 'time' ? current : parseDay(text.split('T')[0])
  if (!day) return null
  const [hour, minute] = text.slice(-5).split(':').map(Number)
  return editLocal(current, range, day, mode === 'date' ? undefined : [hour, minute])
}
