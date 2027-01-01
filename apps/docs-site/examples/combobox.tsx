import { useState } from 'react'
import { Combobox } from 'thestralui/combobox'

export const summary = 'Find teammates by name or skill and keep several people selected.'
export const variants =
  'Remove multiple for one owner. Use filter="manual" when a server supplies matches.'
export const accessibility =
  'Arrow keys move through enabled results. Enter picks, Escape closes, and Backspace on an empty query focuses the last remove button.'
const people = [
  { value: 'mira', label: 'Mira Shah', keywords: ['design'] },
  { value: 'fern', label: 'Fern Lee', keywords: ['research'] },
  { value: 'lea', label: 'Léa Roy', keywords: ['engineering'] },
]

export default function Example() {
  const [members, setMembers] = useState(['mira'])
  return (
    <Combobox
      label="Reviewers"
      placeholder="Name or skill"
      multiple
      options={people}
      value={members}
      onValueChange={setMembers}
    />
  )
}
