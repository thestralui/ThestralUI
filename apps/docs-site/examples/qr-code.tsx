import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { QRCode } from 'thestralui/qr-code'

export const summary = 'Show a pass at the door and switch between two tickets.'
export const variants =
  'Increase size for a longer value. Higher error correction can help a damaged ticket scan, but it may need more room.'
export const accessibility =
  'Name the pass and give the person at the door a short reference they can enter by hand.'

export default function Example() {
  const [second, setSecond] = useState(false)
  const seat = second ? 'C13' : 'C12'
  const reference = second ? 'VJ48' : 'JM23'
  return (
    <YStack alignItems="center" gap={12}>
      <Text fontWeight="bold">Evening concert · Seat {seat}</Text>
      <QRCode
        label={`Concert ticket for seat ${seat}`}
        value={`concert:evening:${seat}:${reference}`}
        alternative={<Text>Booking reference {reference}</Text>}
      />
      <Button onPress={() => setSecond(!second)}>
        {second ? 'Show first ticket' : 'Show second ticket'}
      </Button>
    </YStack>
  )
}
