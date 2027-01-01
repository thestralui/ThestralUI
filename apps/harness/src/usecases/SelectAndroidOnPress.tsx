import { useState } from 'react'
import { Check } from 'thestralui/icons'
import { Adapt, Text, YStack } from 'thestralui'
import { Select } from '../components/Select'
import { Sheet } from '../components/Sheet'

const options = {
  apple: 'Apple',
  pear: 'Pear',
  blackberry: 'Blackberry',
  peach: 'Peach',
} as Record<string, string>

export function SelectAndroidOnPress() {
  const [choice, setChoice] = useState({ value: '', changes: 0 })
  const [settled, setSettled] = useState(false)
  return (
    <YStack flex={1} padding="4" gap="3">
      <Text testID="select-android-title" fontWeight="bold">
        Touch selection inside a sheet
      </Text>
      <Text testID="select-android-instructions">
        Choose an item to record a value change.
      </Text>
      <Select
        value={choice.value}
        onValueChange={(value) =>
          setChoice((previous) => ({ value, changes: previous.changes + 1 }))
        }
        renderValue={(value) => options[value]}
        disablePreventBodyScroll
        zIndex={200000}
      >
        <Select.Trigger
          testID="select-android-trigger"
          aria-label={options[choice.value] ?? 'Select a fruit...'}
          maxWidth={280}
        >
          <Select.Value placeholder="Select a fruit..." />
          <Select.Icon />
        </Select.Trigger>
        <Adapt platform="touch" when="max-md">
          <Sheet
            modal
            transition="medium"
            dismissOnSnapToBottom
            onTransition={({ phase, cause, finished }) => {
              setSettled(phase === 'end' && finished === true && cause !== 'close')
            }}
          >
            <Sheet.Overlay bg="shadow-color" transition="lazy" opacity="enter:0 exit:0" />
            <Sheet.Container>
              <Sheet.Background testID={settled ? 'select-android-settled' : undefined} />
              <Sheet.ScrollView>
                <Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Adapt>
        <Select.Content>
          <Select.Viewport minWidth={200}>
            <Select.Group>
              <Select.Label>Fruits</Select.Label>
              {Object.entries(options).map(([value, label]) => (
                <Select.Item
                  key={value}
                  value={value}
                  testID={`select-android-item-${value}`}
                >
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator marginLeft="auto">
                    <Check size={16} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <YStack gap="2" padding="3">
        <Text testID="select-android-selected-value">
          Selected value: {choice.value || '(none)'}
        </Text>
        <Text testID="select-android-change-count">Change count: {choice.changes}</Text>
        <Text testID="select-android-last-action">
          Last action: {choice.changes ? `selected: ${choice.value}` : 'none'}
        </Text>
      </YStack>
    </YStack>
  )
}
