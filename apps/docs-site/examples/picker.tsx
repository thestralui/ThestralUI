import { Picker } from 'thestralui/picker'

export const summary = 'Choose a seat from a short list.'
export const variants =
  'Use a menu to save space, inline to show all choices, or a wheel to scroll through them.'
export const accessibility =
  'The wheel announces the current choice and position. Arrows and Home or End skip unavailable seats.'

const seats = [
  { value: 'window', label: 'Window' },
  { value: 'middle', label: 'Middle', disabled: true },
  { value: 'aisle', label: 'Aisle' },
  { value: 'any', label: 'No preference' },
]
export default function Example() {
  return <Picker label="Seat" presentation="wheel" options={seats} defaultValue="aisle" />
}
