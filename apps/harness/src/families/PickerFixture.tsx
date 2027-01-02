import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { Picker } from 'thestralui/picker'
import { Picker as DrawnPicker } from 'thestralui/picker/same-style'

const seats = [
  { value: 'aisle', label: 'Aisle', testID: 'seat-aisle' },
  { value: 'middle', label: 'Middle', disabled: true, testID: 'seat-middle' },
  { value: 'window', label: 'Window', testID: 'seat-window' },
]
const departures = [
  { value: 'am', label: 'Morning' },
  { value: 'noon', label: 'Midday', disabled: true },
  { value: 'pm', label: 'Afternoon' },
  { value: 'eve', label: 'Evening' },
  { value: 'night', label: 'Overnight' },
]

export function PickerFixture() {
  const [seat, setSeat] = useState('aisle')
  const [time, setTime] = useState('am')
  const [edits, setEdits] = useState(0)
  return (
    <YStack gap={16}>
      <Field name="seat" gap={8}>
        <Field.Label>Seat preference</Field.Label>
        <Picker
          native
          testID="seat-menu"
          label="Seat preference"
          options={seats}
          value={seat}
          onValueChange={setSeat}
        />
        <Text testID="seat-summary">
          {seats.find((row) => row.value === seat)?.label}
        </Text>
      </Field>
      <Field name="departure" gap={8}>
        <Field.Label>Departure</Field.Label>
        <DrawnPicker
          testID="departure-wheel"
          label="Departure"
          presentation="wheel"
          options={departures}
          value={time}
          onValueChange={(next) => {
            setTime(next)
            setEdits((count) => count + 1)
          }}
        />
        <Text testID="departure-summary">
          {departures.find((row) => row.value === time)?.label}
        </Text>
        <Text testID="departure-edits">{`Changes: ${edits}`}</Text>
      </Field>
    </YStack>
  )
}
