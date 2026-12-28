import { useState } from 'react'
import { Button, Input, KeyboardAvoidingView, Text } from 'thestralui'

export const summary =
  'Keep the PIN confirmation action within reach when the native keyboard opens.'
export const variants =
  'Use stack spacing and alignment to position the fields and action. On web, the container follows the browser layout.'
export const accessibility =
  'Name the PIN field, request a numeric keypad, and announce confirmation in a status region.'

export default function Example() {
  const [pin, setPin] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  return (
    <KeyboardAvoidingView p="4" gap="3" justify="space-between">
      <Input
        aria-label="Four-digit PIN"
        placeholder="Four-digit PIN"
        inputMode="numeric"
        maxLength={4}
        value={pin}
        onChangeText={(value) => {
          setPin(value)
          setConfirmed(false)
        }}
      />
      <Button disabled={!/^\d{4}$/.test(pin)} onPress={() => setConfirmed(true)}>
        Confirm PIN
      </Button>
      <Text role="status">{confirmed && 'PIN confirmed'}</Text>
    </KeyboardAvoidingView>
  )
}
