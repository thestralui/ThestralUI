import type { SystemDatePickerProps } from './system-date-picker.types'
import { InputHost } from '../input/input-controls.native'
function dateMillis(date?: Date) {
  const value = date?.getTime()
  return Number.isFinite(value) ? value : undefined
}

export function SystemDatePicker({
  onValueChange,
  minimumDate,
  maximumDate,
  ...props
}: SystemDatePickerProps) {
  const min = dateMillis(minimumDate)
  const upper = dateMillis(maximumDate)
  const max = min != null && upper != null ? Math.max(min, upper) : upper
  const current = String(dateMillis(props.value) ?? '')
  return (
    <InputHost
      {...props}
      kind="date"
      min={min}
      max={max}
      value={current}
      onChange={(v) => {
        if (!/^-?\d+$/.test(v)) return
        const date = new Date(Number(v))
        const value = dateMillis(date)
        if (value == null) return
        const limit =
          min != null && value < min ? min : max != null && value > max ? max : undefined
        if (limit != null) {
          // The calendar selects local days. Keep a still-available day if its
          // first or last legal time moved while the calendar was on screen.
          if ((props.mode ?? 'date') !== 'date') return
          const boundary = new Date(limit)
          if (boundary.toDateString() !== date.toDateString()) return
          onValueChange(boundary)
          return String(limit)
        }
        onValueChange(date)
        return String(value)
      }}
    />
  )
}
