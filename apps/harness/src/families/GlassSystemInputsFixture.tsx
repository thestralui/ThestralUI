import {
  SystemColorWell,
  SystemDatePicker,
  SystemPicker,
  SystemSegmentedControl,
  SystemSlider,
  SystemStepper,
  SystemToggle,
} from '@thestralui/glass/native'
import { useState } from 'react'
import { YStack } from 'thestralui'

const periods = [
  { value: 'morning', label: 'Morning' },
  { value: 'evening', label: 'Evening' },
]

export function GlassSystemInputsFixture() {
  const [date, setDate] = useState(() => new Date(2026, 0, 1))
  const [period, setPeriod] = useState('morning')
  const [volume, setVolume] = useState(4)
  const [enabled, setEnabled] = useState(false)
  const [color, setColor] = useState('#3264a8')
  return (
    <YStack gap="3">
      <SystemDatePicker label="Reminder date" value={date} onValueChange={setDate} />
      <SystemPicker
        label="Time of day"
        options={periods}
        value={period}
        onValueChange={setPeriod}
      />
      <SystemSegmentedControl
        label="Selected period"
        options={periods}
        value={period}
        onValueChange={setPeriod}
      />
      <SystemSlider
        label="Volume"
        min={0}
        max={10}
        step={1}
        value={volume}
        onValueChange={setVolume}
      />
      <SystemStepper
        label="Adjust volume"
        min={0}
        max={10}
        value={volume}
        onValueChange={setVolume}
      />
      <SystemToggle label="Enable reminder" value={enabled} onValueChange={setEnabled} />
      <SystemColorWell label="Reminder color" value={color} onValueChange={setColor} />
    </YStack>
  )
}
