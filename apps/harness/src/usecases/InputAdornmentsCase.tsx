import { useState } from 'react'
import { Field, Input, Label, YStack, isWeb } from 'thestralui'
import { AdornedInput } from 'thestralui/unstyled'
import { InputAdornmentsFixture } from '../families/InputAdornmentsFixture'
import { DemoFrame } from '../families/DemoFrame'

export function InputAdornmentsCase() {
  const [refused, setRefused] = useState(false)
  const [owner, setOwner] = useState('Trail guide')
  return (
    <DemoFrame gap={18} scrollTestID={isWeb ? undefined : 'editor-scroll'}>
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
      {!isWeb && (
        <Field name="permit" gap={6} invalid={refused}>
          <Field.Label>Permit number</Field.Label>
          <Input
            native={false}
            testID="adorn-verified"
            aria-label="Permit number"
            prefix="ID"
            value="008"
            onChangeText={() => setRefused(true)}
            action={{ label: 'Remove', onPress: () => setRefused(true) }}
          />
          {refused && <Field.Error testID="adorn-refused">Permit is locked.</Field.Error>}
        </Field>
      )}
    </DemoFrame>
  )
}
