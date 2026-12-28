import { useState } from 'react'
import { Button, Input, KeyboardAvoidingView, Text } from 'thestralui'

export function KeyboardAvoidingViewFixture() {
  const [pin, setPin] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  return (
    <KeyboardAvoidingView padding="4" gap="3" justifyContent="space-between">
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
      {confirmed && <Text>PIN confirmed</Text>}
      <Button disabled={!/^\d{4}$/.test(pin)} onPress={() => setConfirmed(true)}>
        Confirm PIN
      </Button>
    </KeyboardAvoidingView>
  )
}
