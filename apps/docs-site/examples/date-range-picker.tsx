import { useState } from 'react'
import { DateRangePicker, type DateRange } from 'thestralui/date-range-picker'
export const summary = 'Choose the first and last days of a stay.'
export const variants = 'Both days count. Choose the same day twice for a one-day stay.'
export const accessibility =
  'The start and end captions announce each proposed date before confirmation.'
export default function Example() {
  const [stay, setStay] = useState<DateRange | null>(null)
  return <DateRangePicker label="Stay" value={stay} onValueChange={setStay} />
}
