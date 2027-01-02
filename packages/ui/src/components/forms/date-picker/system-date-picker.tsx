'use client'
import { useSystemField } from '../input/use-system-field'
import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { useState, type KeyboardEvent } from 'react'
import { fieldValue, calendarFocus } from '../../../runtime/ports/input-controls'
import {
  controlElements as html,
  Frame,
  controlSymbol,
  useCalendarSettings,
} from '../input/input-controls'
import type { SystemDatePickerProps } from './system-date-picker.types'

function formatField(value: Date, mode: 'date' | 'time' | 'datetime') {
  const pad = (n: number) => String(n).padStart(2, '0')
  const date =
    String(value.getFullYear()).padStart(4, '0') +
    '-' +
    pad(value.getMonth() + 1) +
    '-' +
    pad(value.getDate())
  const time = pad(value.getHours()) + ':' + pad(value.getMinutes())
  return mode === 'time' ? time : mode === 'date' ? date : date + 'T' + time
}

function parseField(text: string, current: Date, mode: 'date' | 'time' | 'datetime') {
  const result = new Date(current)
  if (mode !== 'time') {
    const [year, month, day] = text.split('T')[0].split('-').map(Number)
    result.setFullYear(year, month - 1, day)
  }
  if (mode !== 'date') {
    const [hour, minute] = text.slice(-5).split(':').map(Number)
    result.setHours(hour, minute, 0, 0)
  }
  return result
}

function monthStart(value: Date, offset = 0) {
  const month = new Date(value)
  month.setDate(1)
  month.setMonth(month.getMonth() + offset)
  return month
}

function weekStart(locale?: string) {
  if (typeof Intl === 'undefined' || !Intl.Locale || !Intl.DateTimeFormat) return 0
  const language = new Intl.Locale(
    locale ?? new Intl.DateTimeFormat().resolvedOptions().locale
  ) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  return (language.getWeekInfo?.()?.firstDay ?? language.weekInfo?.firstDay ?? 7) % 7
}

function Calendar(props: SystemDatePickerProps) {
  const { value, minimumDate, maximumDate } = props
  const { locale, direction } = useCalendarSettings(props.direction)
  const [month, setMonth] = useState(() => monthStart(value))
  const startOfWeek = weekStart(locale)
  const [focusDay, setFocusDay] = useState(value.getDate())
  function label(date: Date, options: Intl.DateTimeFormatOptions) {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return date.toLocaleDateString(locale, options)
    }
    // Date's locale methods can ignore all options on runtimes without Intl.
    if (options.weekday)
      return date.toDateString().slice(0, options.weekday === 'short' ? 3 : 1)
    if (options.day) return String(date.getDate())
    const key = formatField(date, 'date')
    return options.month ? key.slice(0, -3) : key
  }
  const previous = monthStart(month, -1)
  const next = monthStart(month, 1)
  const last = new Date(next)
  last.setDate(0)
  const dayKey = (date: Date) => formatField(date, 'date')
  const min = minimumDate && dayKey(minimumDate),
    max = maximumDate && dayKey(maximumDate)
  const firstAvailable = min && min > dayKey(month) ? minimumDate!.getDate() : 1
  const lastAvailable =
    max && max < dayKey(last) ? maximumDate!.getDate() : last.getDate()
  const activeDay = Math.max(firstAvailable, Math.min(lastAvailable, focusDay))
  function navigateDay(event: KeyboardEvent<React.ComponentRef<'span'>>, day: Date) {
    const horizontal = direction === 'rtl' ? -1 : 1
    const delta = {
      ArrowRight: horizontal,
      ArrowLeft: -horizontal,
      ArrowDown: 7,
      ArrowUp: -7,
      Home: -((day.getDay() - startOfWeek + 7) % 7),
      End: 6 - ((day.getDay() - startOfWeek + 7) % 7),
    }[event.key]
    if (delta == null) return
    event.preventDefault()
    const focus = calendarFocus(event.currentTarget)
    const target = new Date(day)
    target.setDate(day.getDate() + delta)
    const key = dayKey(target)
    if ((min && key < min) || (max && key > max)) return
    if (
      target.getMonth() !== month.getMonth() ||
      target.getFullYear() !== month.getFullYear()
    )
      setMonth(monthStart(target))
    setFocusDay(target.getDate())
    renderer.requestFrame(() => focus(key))
  }
  return (
    <html.div className="calendar">
      <html.div className="month">
        {[previous, month, next].map((date, i) =>
          i === 1 ? (
            <html.strong key={i} dir="auto" aria-live="polite">
              {label(date, { month: 'long', year: 'numeric' })}
            </html.strong>
          ) : (
            <html.button
              type="button"
              key={i}
              aria-label={label(date, { month: 'long', year: 'numeric' })}
              disabled={
                props.disabled ||
                (i === 0 ? !!min && dayKey(month) <= min : !!max && dayKey(next) > max)
              }
              onClick={() => setMonth(date)}
            >
              {controlSymbol((i === 0) === (direction === 'ltr') ? 'left' : 'right')}
            </html.button>
          )
        )}
      </html.div>
      <html.div className="days">
        {Array.from({ length: 7 }, (_, i) => {
          const weekday = new Date(2024, 0, 7 + startOfWeek + i)
          return (
            <html.span key={i} aria-hidden>
              <html.span className="weekday-short">
                {label(weekday, { weekday: 'short' })}
              </html.span>
              <html.span className="weekday-narrow">
                {label(weekday, { weekday: 'narrow' })}
              </html.span>
            </html.span>
          )
        })}
        {Array.from({ length: last.getDate() }, (_, i) => {
          const day = new Date(value)
          day.setFullYear(month.getFullYear(), month.getMonth(), i + 1)
          const key = dayKey(day)
          return (
            <html.button
              type="button"
              key={key}
              data-day={key}
              tabIndex={i + 1 === activeDay ? 0 : -1}
              onKeyDown={(e) => navigateDay(e, day)}
              onFocus={() => setFocusDay(i + 1)}
              aria-label={label(day, { dateStyle: 'full' })}
              aria-pressed={key === dayKey(value)}
              disabled={props.disabled || (!!min && key < min) || (!!max && key > max)}
              style={
                i === 0
                  ? { gridColumnStart: ((month.getDay() - startOfWeek + 7) % 7) + 1 }
                  : undefined
              }
              onClick={() => props.onValueChange(day)}
            >
              {label(day, { day: 'numeric' })}
            </html.button>
          )
        })}
      </html.div>
    </html.div>
  )
}

export function SystemDatePicker(props: SystemDatePickerProps) {
  const field = useSystemField(props)
  const { mode = 'date', value, minimumDate, maximumDate } = props
  const inline = props.presentation === 'inline' && mode !== 'time'
  const fieldMode = inline ? 'time' : mode
  function change(date: Date) {
    if (Number.isFinite(+date))
      field.onValueChange(
        new Date(
          Math.max(
            minimumDate?.getTime() ?? -Infinity,
            Math.min(maximumDate?.getTime() ?? Infinity, +date)
          )
        )
      )
  }
  const bound = (date?: Date) =>
    date &&
    (fieldMode !== 'time' || formatField(date, 'date') === formatField(value, 'date'))
      ? formatField(date, fieldMode)
      : undefined
  return (
    <Frame {...props} group={inline ? { ...field.group, role: 'group' } : undefined}>
      {inline && (
        <Calendar
          key={value.getFullYear() + '-' + value.getMonth()}
          {...props}
          disabled={field.disabled}
          onValueChange={change}
        />
      )}
      {(!inline || mode === 'datetime') && (
        <html.input
          {...(inline ? field.aria : field.widget)}
          disabled={field.disabled}
          data-testid={inline && props.testID ? props.testID + '-time' : props.testID}
          className="field"
          type={fieldMode === 'datetime' ? 'datetime-local' : fieldMode}
          value={formatField(value, fieldMode)}
          min={bound(minimumDate)}
          max={bound(maximumDate)}
          onChange={(e) => {
            if (fieldValue(e)) change(parseField(fieldValue(e), value, fieldMode))
          }}
        />
      )}
    </Frame>
  )
}
