import { Timeline } from 'thestralui/timeline'

export const summary = 'Follow a parcel from the warehouse to the front door.'
export const variants =
  'Dates are optional. Supply events in the order readers should encounter them.'
export const accessibility =
  'The named list gives each event a title, description and local time.'

export default function Example() {
  return (
    <Timeline
      label="Tracking history"
      entries={[
        {
          id: 'a',
          title: 'Out for delivery',
          detail: 'With the local courier',
          at: new Date(2026, 4, 14, 8, 45),
        },
        {
          id: 'b',
          title: 'Delivered',
          detail: 'Left with reception',
          at: new Date(2026, 4, 14, 11, 12),
        },
      ]}
    />
  )
}
