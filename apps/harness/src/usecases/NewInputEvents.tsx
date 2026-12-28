import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { Input } from 'thestralui/unstyled'

export function NewInputEvents() {
  const [editing, setEditing] = useState({ value: '', changes: 0, submits: 0 })
  return (
    <YStack gap="2" padding="3">
      <Input
        aria-label="Entry"
        testID="event-input"
        value={editing.value}
        onChange={(event) => {
          const value = event.target.value
          setEditing((previous) => ({
            ...previous,
            value,
            changes: previous.changes + 1,
          }))
        }}
        onSubmitEditing={() => {
          setEditing((previous) => ({ ...previous, submits: previous.submits + 1 }))
        }}
      />
      <Text testID="submit-count">Submits: {editing.submits}</Text>
      <Text testID="change-count">Changes: {editing.changes}</Text>
      <Text testID="value-display">Value: {editing.value}</Text>
    </YStack>
  )
}
