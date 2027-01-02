export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type CalendarBounds = {
  minimumDate?: Date
  maximumDate?: Date
  firstDayOfWeek?: WeekStart
}

export function validDate(date?: Date | null): date is Date {
  return date instanceof Date && Number.isFinite(date.getTime())
}

export function civil(year: number, month: number, day: number) {
  const value = new Date(0)
  value.setHours(12, 0, 0, 0)
  value.setFullYear(year, month, day)
  return value
}
export function atNoon(date: Date, offset = 0) {
  return civil(date.getFullYear(), date.getMonth(), date.getDate() + offset)
}
export function dayKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-')
}
export function pad(n: number) {
  return String(n).padStart(2, '0')
}
export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  const date = civil(y, m - 1, d)
  return validDate(date) && dayKey(date) === key ? date : null
}
export function sameDay(a?: Date | null, b?: Date | null) {
  return a && b ? dayKey(a) === dayKey(b) : a === b
}
export function pageMonth(date: Date, delta: number) {
  const last = civil(date.getFullYear(), date.getMonth() + delta + 1, 0)
  last.setDate(Math.min(last.getDate(), date.getDate()))
  return last
}
export function bounds({ minimumDate, maximumDate }: CalendarBounds, days = false) {
  const clean = (d?: Date) => (validDate(d) ? (days ? atNoon(d) : d) : undefined)
  const min = clean(minimumDate)
  const max = clean(maximumDate)
  return { minimumDate: min, maximumDate: min && max && min > max ? min : max }
}
export function limit(value: Date, { minimumDate, maximumDate }: CalendarBounds) {
  if (minimumDate && value < minimumDate) return minimumDate
  if (maximumDate && value > maximumDate) return maximumDate
  return value
}

export function weekStart(locale?: string, override?: WeekStart): WeekStart {
  if (override != null) return override
  let region = locale
    ?.match(/^[a-z]{2,3}-(?:[a-z]{4}-)?([a-z]{2})\b/i)?.[1]
    ?.toUpperCase()
  try {
    if (typeof Intl !== 'undefined' && Intl.Locale) {
      const language = new Intl.Locale(
        locale || new Intl.DateTimeFormat().resolvedOptions().locale
      ) as Intl.Locale & {
        getWeekInfo?: () => { firstDay: number }
        weekInfo?: { firstDay: number }
      }
      const first = language.getWeekInfo?.()?.firstDay ?? language.weekInfo?.firstDay
      if (first) return (first % 7) as WeekStart
      region = language.region ?? language.maximize?.().region ?? region
    }
  } catch {
    /* A partial Intl implementation may expose only the region. */
  }
  if (region === 'MV') return 5
  if (region && 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' ').includes(region))
    return 6
  if (
    region &&
    'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'
      .split(' ')
      .includes(region)
  )
    return 0
  return 1
}
export function gregorian(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
) {
  if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return
  try {
    return new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory' })
  } catch {
    try {
      return new Intl.DateTimeFormat(undefined, { ...options, calendar: 'gregory' })
    } catch {
      return
    }
  }
}
export function formatDate(
  date: Date,
  locale?: string,
  mode: 'date' | 'time' | 'datetime' = 'date'
) {
  const formatted = gregorian(locale, {
    dateStyle: mode === 'time' ? undefined : 'medium',
    timeStyle: mode === 'date' ? undefined : 'short',
  })
  const time = pad(date.getHours()) + ':' + pad(date.getMinutes())
  return (
    formatted?.format(date) ??
    (mode === 'date' ? dayKey(date) : mode === 'time' ? time : dayKey(date) + ' ' + time)
  )
}
export function moveDay(
  date: Date,
  key: string,
  start: WeekStart,
  rtl: boolean,
  shift: boolean
) {
  const index = (date.getDay() - start + 7) % 7
  if (key === 'PageUp' || key === 'PageDown')
    return pageMonth(date, (key === 'PageUp' ? -1 : 1) * (shift ? 12 : 1))
  const delta = {
    ArrowRight: rtl ? -1 : 1,
    ArrowLeft: rtl ? 1 : -1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -index,
    End: 6 - index,
  }[key]
  return delta == null ? undefined : atNoon(date, delta)
}
