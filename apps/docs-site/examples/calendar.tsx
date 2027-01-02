import { useState } from 'react'
import { Calendar } from 'thestralui/calendar'
export const summary = 'Pick an arrival day from the current month.'
export const variants =
  'Set minimumDate and maximumDate to limit the dates guests can book.'
export const accessibility =
  'Use the month and year headings to jump farther. Arrow keys move one day or one week.'
export default function Example() {
  const [today] = useState(() => new Date())
  return (
    <Calendar
      label="Arrival"
      minimumDate={today}
      style={{ width: '100%', maxWidth: 480 }}
    />
  )
}
