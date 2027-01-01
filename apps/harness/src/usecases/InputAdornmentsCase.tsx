import { useState } from 'react'
import { Input, Label, YStack } from 'thestralui'
import { InputAdornmentsFixture } from '../families/InputAdornmentsFixture'

export function InputAdornmentsCase() {
  const [owner, setOwner] = useState('Trail guide')
  return (
    <YStack width="100%" maxWidth={440} gap={18} padding={16}>
      <InputAdornmentsFixture />
      <YStack gap={6}>
        <Label htmlFor="route-owner">Route owner</Label>
        <Input
          id="route-owner"
          testID="adorn-disabled"
          aria-label="Route owner"
          native={false}
          value={owner}
          disabled
          action={{ label: 'Reset', onPress: () => setOwner('') }}
        />
      </YStack>
    </YStack>
  )
}
