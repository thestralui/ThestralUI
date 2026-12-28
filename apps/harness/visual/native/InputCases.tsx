import {
  SystemColorWell,
  SystemDatePicker,
  SystemPicker,
  SystemSegmentedControl,
  SystemSlider,
  SystemStepper,
  SystemToggle,
  SystemTextField,
} from '@thestralui/glass/native'
import { useState } from 'react'
import { Platform, View } from 'react-native'

const periods = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
]
const testID = 'native-input'

function Control({ name }: { name: string }) {
  const [enabled, setEnabled] = useState(name === 'SystemToggleOn')
  const [title, setTitle] = useState('')
  const ios = Platform.OS === 'ios'
  const [level, setLevel] = useState(5)
  const [period, setPeriod] = useState('afternoon')
  const [color, setColor] = useState('#3264a8')
  // Use the same local wall time on both phones, independently of their time zones.
  const [date, setDate] = useState(() => new Date(2032, 4, 18, 14, 30))
  const choices = {
    testID,
    label: 'Time of day',
    options: periods,
    value: period,
    onValueChange: setPeriod,
  }
  const range = {
    testID,
    label: 'Volume',
    min: 0,
    max: 10,
    value: level,
    onValueChange: setLevel,
  }

  switch (name) {
    case 'SystemToggleOn':
    case 'SystemToggleOff':
      return (
        <SystemToggle
          testID={testID}
          style={{ alignSelf: 'center', width: 64 }}
          label="Enable reminders"
          value={enabled}
          onValueChange={setEnabled}
        />
      )
    case 'SystemSlider':
      return <SystemSlider {...range} />
    case 'SystemStepper':
      return <SystemStepper {...range} showValue />
    case 'SystemSegmentedControl':
      return (
        <SystemSegmentedControl
          {...choices}
          fullWidth
          style={ios ? { height: 44 } : undefined}
        />
      )
    case 'SystemPickerMenu':
      return (
        <SystemPicker
          {...choices}
          presentation="menu"
          style={ios ? { alignSelf: 'center', height: 44 } : { alignSelf: 'center' }}
        />
      )
    case 'SystemPickerWheel':
      return <SystemPicker {...choices} presentation="wheel" />
    case 'SystemPickerInline':
    case 'SystemPickerRadio':
      return (
        <SystemPicker
          {...choices}
          presentation="inline"
          inlineIndicator={name === 'SystemPickerRadio' ? 'radio' : 'checkmark'}
        />
      )
    case 'SystemDatePicker':
    case 'SystemTimePicker':
    case 'SystemDateTimeWheels':
    case 'SystemDateInline':
      return (
        <SystemDatePicker
          testID={testID}
          label={name === 'SystemTimePicker' ? 'Reminder time' : 'Reminder date'}
          mode={
            name === 'SystemTimePicker'
              ? 'time'
              : name === 'SystemDateTimeWheels'
                ? 'datetime'
                : 'date'
          }
          presentation={
            name === 'SystemDateTimeWheels'
              ? 'wheels'
              : name === 'SystemDateInline'
                ? 'inline'
                : 'compact'
          }
          style={
            name === 'SystemDatePicker' || name === 'SystemTimePicker'
              ? ios
                ? { width: 180, height: 44 }
                : { width: 180, alignSelf: 'center' }
              : undefined
          }
          value={date}
          onValueChange={setDate}
        />
      )
    case 'SystemColorWell':
    case 'SystemColorPicker':
      return (
        <SystemColorWell
          testID={testID}
          label="Reminder color"
          style={ios ? { width: 36, height: 36 } : undefined}
          value={color}
          onValueChange={setColor}
        />
      )
    case 'TextFieldFocused':
      // Keep the native keyboard visible without a blinking insertion point or
      // suggestions learned from previous sessions.
      return (
        <SystemTextField
          testID={testID}
          label="Reminder title"
          value={title}
          onValueChange={setTitle}
          placeholder="Morning walk"
          autoFocus
          caretHidden
          autoCorrect={false}
        />
      )
    default:
      throw new Error(`Unknown native input: ${name}`)
  }
}

export function InputCases({ name }: { name: string }) {
  return (
    <View
      testID="native-input-target"
      style={{
        width: '100%',
        alignItems: 'center',
        marginBottom: name === 'TextFieldFocused' ? 180 : 0,
      }}
    >
      <Control key={name} name={name} />
    </View>
  )
}
