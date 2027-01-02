import { useState } from 'react'
import { Label, YStack } from 'thestralui'
import { AdornedInput } from 'thestralui/unstyled'
import { InputAdornmentsFixture } from '../families/InputAdornmentsFixture'
import { DemoFrame } from '../families/DemoFrame'

export function InputAdornmentsCase() {
  const [owner, setOwner] = useState('Trail guide')
  return (
    <DemoFrame gap={18}>
      <InputAdornmentsFixture />
      <YStack gap={6}>
        <Label htmlFor="route-owner">Route owner</Label>
        <AdornedInput
          id="route-owner"
          testID="adorn-disabled"
          aria-label="Route owner"
          native={false}
          value={owner}
          disabled
          action={{ label: 'Reset', onPress: () => setOwner('') }}
        />
      </YStack>
    </DemoFrame>
  )
}
