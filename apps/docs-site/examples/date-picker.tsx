import { useState } from 'react'
import { DatePicker } from 'thestralui/date-picker'

export const summary = 'Schedule a visit using a local date and time.'
export const variants =
  'Use inline for an always visible month, or wheels for day, month and year columns.'
export const accessibility =
  'Arrow keys move between dates. Page Up and Page Down move a month at a time. Hold Shift to move by year.'

export default function Example() {
  const [today] = useState(() => new Date())
  return (
    <DatePicker label="Visit" mode="datetime" minimumDate={today} defaultValue={today} />
  )
}
